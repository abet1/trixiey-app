import "server-only";
import {generateRequestDetails} from "web-push";
import {createHash} from "node:crypto";
import type {Reminder} from "@/domain/reminders";
import {reminders,isQuiet,lifetime} from "@/domain/reminders";
import {localClock} from "@/domain/greeting";
import {check,headers,logicalId} from "../repositories/schema";
import {load,Worksheet,type Located} from "../repositories/workbook";
import {project,rows,validateRelations} from "../repositories/planner";
import type {Sheets} from "../google/sheets";
import type {Config} from "./config";
import {allowedEndpoint,expired,retire,stamp,unseal,type Device,type Delivery} from "./subscriptions";

type Logs=Map<string,Located<"NotificationLog">>;
type Sender=(target:Delivery["subscription"],message:Reminder,id:string,c:Config,expiresAt:number)=>Promise<number|"skipped">;
export const send:Sender=async(target,message,id,c,expiresAt)=>{
  check(allowedEndpoint(target.endpoint));
  // Sheets operations and earlier devices can consume the reminder window.
  const ttl=Math.min(message.ttl,Math.floor((expiresAt-Date.now())/1000));
  if(ttl<=0) return "skipped";
  const topic=createHash("sha256").update(id).digest("base64url").slice(0,32);
  const payload=JSON.stringify({body:message.body,route:message.route,tag:topic});
  const details=generateRequestDetails(target,payload,{TTL:ttl,topic,vapidDetails:c.vapid});
  const response=await fetch(target.endpoint,{method:"POST",headers:details.headers,body:new Uint8Array(details.body),
    signal:AbortSignal.timeout(6000),redirect:"error",cache:"no-store",credentials:"omit"});
  await response.body?.cancel().catch(()=>{});
  return response.status;
};

export function logId(book:string,device:string,message:Reminder) {
  return logicalId(book,"NotificationLog",device,message.kind,message.key);
}

export async function deliver(client:Sheets,c:Config,row:Device,message:Reminder,now:Date,transport:Sender=send) {
  if(expired(row,now)) {
    await retire(client,row,now);
    return "expired";
  }
  const target=unseal(c,client.book,row);
  const sheet=new Worksheet(client,"NotificationLog");
  const id=logId(client.book,row.id,message);
  if(await sheet.get(id)) return "duplicate";
  // Persist and reread before handing a payload to the provider. A lost response
  // leaves a pending or ambiguous record which must never cause a blind resend.
  const pending=await sheet.put({...stamp(id,now),subscriptionId:row.id,kind:message.kind,windowKey:message.key,
    status:"pending",attempts:1,attemptedAt:now.toISOString(),errorCode:null},null);
  const current=await new Worksheet(client,"PushSubscriptions").get(row.id);
  let code:number|"skipped"="skipped";
  if(current && current.revision===row.revision && !current.disabledAt) {
    const end=Math.floor(now.getTime()/1000)*1000+message.ttl*1000;
    const expiresAt=current.expiresAt?Math.min(end,Date.parse(current.expiresAt)):end;
    try {code=await transport(target.subscription,message,id,c,expiresAt);} catch {code=0;}
  }
  if(code==="skipped") {
    await sheet.put({...pending,...stamp(id,now,pending),status:"skipped",attempts:0},pending.revision);
    return "skipped";
  }
  const accepted=code>=200 && code<300;
  const gone=code===404 || code===410;
  if(gone && current) await retire(client,current,now);
  await sheet.put({...pending,...stamp(id,now,pending),status:accepted?"accepted":"failed",
    errorCode:accepted?null:code?"HTTP_"+code:"UNKNOWN"},pending.revision);
  return gone?"expired":accepted?"accepted":"failed";
}

export async function testDevice(client:Sheets,c:Config,row:Device,requestId:string,now:Date,transport:Sender=send) {
  const db=await load(client,["Profile","NotificationLog"]);
  const zone=rows(db.Profile)[0].timezone;
  const data=unseal(c,client.book,row);
  const clock=localClock(now,zone);
  check(!isQuiet(clock,data.choices),"QUIET",409);
  const message:Reminder={kind:"test",key:requestId,route:"/notifications",body:"Your Bloom notifications are working.",
    ttl:Math.min(60,lifetime(now,clock,data.choices,2))};
  const prior=db.NotificationLog.get(logId(client.book,row.id,message));
  if(prior) return prior.row.status==="accepted"?"accepted":"duplicate";
  check(!rows(db.NotificationLog).some(log=>log.kind==="test" && log.subscriptionId===row.id &&
    now.getTime()-Date.parse(log.createdAt)<60000),"WAIT_ONE_MINUTE",429);
  return deliver(client,c,row,message,now,transport);
}

// One rolling marker per scheduler. Only a newer server-validated slot can advance it.
async function reserve(client:Sheets,source:string,slot:number,now:Date,logs:Logs) {
  const subscriptionId=logicalId(client.book,"NotificationLog","scheduler");
  const id=logicalId(client.book,"NotificationLog",subscriptionId,"tick",source);
  const prior=logs.get(id)?.row;
  if(prior && prior.attempts>=slot) return false;
  await new Worksheet(client,"NotificationLog").put({...stamp(id,now,prior),subscriptionId,kind:"tick",
    windowKey:source,status:"accepted",attempts:slot,attemptedAt:now.toISOString(),errorCode:null},prior?.revision??null);
  return true;
}

async function prune(client:Sheets,logs:Logs,now:Date,disabled:Set<string>) {
  const changes=[...logs.values()].filter(({row})=>row.kind!=="tick" &&
    (disabled.has(row.subscriptionId) || Date.parse(row.createdAt)<now.getTime()-30*86400000))
    .flatMap(log=>log.positions.map(n=>({range:"NotificationLog!A"+n,values:[headers("NotificationLog").map(()=>"")]})));
  if(changes.length) await client.update(changes);
}

export async function dispatch(client:Sheets,c:Config,source:"daily"|"script",slot:number,now:Date,transport:Sender=send) {
  const counts={accepted:0,failed:0,skipped:0,expired:0,duplicate:0};
  await client.titles();
  // Reuse the planner's occurrence and archive rules without fetching letters,
  // study history or subtask text on every scheduler tick.
  const db={
    ...await load(client,["SchemaMeta","Profile","Settings","Semesters","Subjects","Schedules",
      "ScheduleExceptions","Events","Tasks","PushSubscriptions","NotificationLog"]),
    Messages:new Map(),FocusSessions:new Map(),Subtasks:new Map(),
  };
  validateRelations(db);
  const logs=db.NotificationLog;
  if(!await reserve(client,source,slot,now,logs)) return {...counts,replayed:true};
  const data=project(db,now);
  const zone=rows(db.Profile)[0].timezone;
  const disabled=new Set<string>();
  for(const row of rows(db.PushSubscriptions)) {
    if(row.disabledAt) {disabled.add(row.id);continue;}
    try {
      if(expired(row,now)) {
        await retire(client,row,now);
        counts.expired++;
        disabled.add(row.id);
        continue;
      }
      const {choices}=unseal(c,client.book,row);
      const options=reminders(data,choices,now,zone,source);
      const item=options.find(m=>!logs.has(logId(client.book,row.id,m)));
      if(!item) {counts.skipped++;continue;}
      const outcome=await deliver(client,c,row,item,now,transport);
      counts[outcome]++;
      if(outcome==="expired") disabled.add(row.id);
    } catch {counts.failed++;}
  }
  if(source==="daily") await prune(client,logs,now,disabled);
  return counts;
}
