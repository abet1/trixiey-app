import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

export const id = z.uuid();
export const instant = z.iso.datetime({precision:3});
export const day = z.iso.date();
export const time = z.iso.time({precision:-1});
export const title = z.string().trim().min(1).max(160);
const optional = title.nullable();
const flag = z.boolean();
const notes = z.string().max(4000).nullable();
const stamp = {id,createdAt:instant,updatedAt:instant,revision:z.int().positive(),lastMutationId:id};
const archivedAt = instant.nullable();
const duration = z.int().min(1).max(180);
const subjectId = id.nullable();
export const intervals = z.array(z.tuple([instant,instant])).min(1);
export const schema = {
  Profile:z.strictObject({...stamp,displayName:title,nickname:title,program:optional,
    timezone:title.refine(v=>{try {new Intl.DateTimeFormat("en",{timeZone:v});return true;}catch{return false;}})}),
  Semesters:z.strictObject({...stamp,name:title,startDate:day,endDate:day,archivedAt}).refine(s=>s.startDate<=s.endDate),
  Subjects:z.strictObject({...stamp,semesterId:id,name:title,code:optional,professor:optional,room:optional,
    color:z.enum(["sage","lavender","peach","petal","butter"]),archivedAt,notes}),
  Schedules:z.strictObject({...stamp,subjectId:id,weekday:z.int().min(1).max(7),startTime:time,endTime:time,
    room:optional,validFrom:day.nullable(),validTo:day.nullable(),archivedAt,classType:optional,notes})
    .refine(s=>s.startTime<s.endTime && (!s.validFrom || !s.validTo || s.validFrom<=s.validTo)),
  ScheduleExceptions:z.strictObject({...stamp,scheduleId:id,originalDate:day,action:z.enum(["cancel","move","restore"]),
    newDate:day.nullable(),startTime:time.nullable(),endTime:time.nullable(),room:optional})
    .refine(s=>s.action==="move"?!!(s.newDate && s.startTime && s.endTime && s.startTime<s.endTime):
      !s.newDate && !s.startTime && !s.endTime && !s.room),
  Events:z.strictObject({...stamp,title,kind:z.enum(["event","exam","break","countdown"]),subjectId,semesterId:id.nullable(),
    startDate:day,startTime:time.nullable(),endDate:day,endTime:time.nullable(),notes,archivedAt,
    color:z.enum(["sage","lavender","peach","petal","butter"]).nullable()})
    .refine(e=>e.startTime && e.endTime ? e.startDate+e.startTime<e.endDate+e.endTime :
      !e.startTime && !e.endTime && e.startDate<=e.endDate),
  Tasks:z.strictObject({...stamp,title,subjectId,dueDate:day.nullable(),dueTime:time.nullable(),
    priority:z.enum(["low","normal","high","urgent"]),notes,completedAt:instant.nullable(),archivedAt})
    .refine(t=>!t.dueTime || !!t.dueDate),
  Subtasks:z.strictObject({...stamp,taskId:id,title,position:z.int().nonnegative(),completedAt:instant.nullable(),archivedAt}),
  FocusSessions:z.strictObject({...stamp,subjectId,phase:z.enum(["focus","short","long"]),cycleIndex:z.int().positive(),
    plannedSeconds:z.int().min(60).max(10800),startedAt:instant,endedAt:instant,segments:intervals,
    activeMs:z.int().positive(),outcome:z.enum(["completed","abandoned"]),taskId:id.nullable()})
    .refine(s=> {
      let last = s.startedAt, total=0;
      for (const [from,to] of s.segments) {
        if (from<last || from>=to || to>s.endedAt) return false;
        total+=Date.parse(to)-Date.parse(from);
        last=to;
      }
      return total===s.activeMs && total<=s.plannedSeconds*1000 &&
        (s.outcome==="completed")===(total===s.plannedSeconds*1000);
    }),
  Messages:z.strictObject({...stamp,kind:z.enum(["daily","dated","letter","dedication"]),title:optional,
    body:z.string().trim().min(1).max(12000),showOn:day.nullable(),enabled:flag,archivedAt})
    .refine(m=>(m.kind==="letter" || m.kind==="dated")===!!m.showOn),
  Settings:z.strictObject({...stamp,activeSemesterId:id.nullable(),focusMin:duration,shortMin:duration,longMin:duration,
    cycleLength:z.int().min(1).max(12),pushEnabled:flag,dailyEnabled:flag,deadlineEnabled:flag,
    quietStart:time.nullable(),quietEnd:time.nullable(),sunday:flag,
    greeting:z.enum(["time","hello","welcome"]).nullable(),showMascot:flag.nullable(),
    decorativeMotion:flag.nullable(),welcomeDone:flag.nullable()})
    .refine(s=>!!s.quietStart===!!s.quietEnd && (!s.quietStart || s.quietStart!==s.quietEnd)),
  // v5 reserved these three cells. Store only a sealed envelope or an erased tombstone.
  PushSubscriptions:z.strictObject({...stamp,endpoint:z.string().regex(/^sealed1\.[A-Za-z0-9_-]+$/).max(10000).nullable(),
    p256dh:z.null(),auth:z.null(),expiresAt:instant.nullable(),disabledAt:instant.nullable()})
    .refine(row=>!!row.disabledAt!==!!row.endpoint),
  NotificationLog:z.strictObject({...stamp,subscriptionId:id,kind:z.enum(["digest","test","deadline","exam","class","tick"]),windowKey:title,
    status:z.enum(["pending","accepted","failed","skipped"]),attempts:z.int().nonnegative(),attemptedAt:instant.nullable(),errorCode:optional}),
  SchemaMeta:z.strictObject({...stamp,version:z.int().positive(),migrationKey:title,appliedAt:instant,
    headerDigest:z.string().regex(/^[a-f0-9]{64}$/)}),
};

export type Tab = keyof typeof schema;
export type Row<K extends Tab> = z.infer<typeof schema[K]>;
export type Cell = string | number | boolean;
export const tabs = Object.keys(schema) as Tab[];
export const headers = (tab:Tab) => Object.keys(schema[tab].shape);
const hash = (s:string) => createHash("sha256").update(s).digest("hex");
export const digest = hash(JSON.stringify(tabs.map(tab=>[tab,headers(tab)])));
export const v4Headers=(tab:Tab)=>headers(tab).filter(k=>tab!=="Settings" ||
  !["greeting","showMascot","decorativeMotion","welcomeDone"].includes(k));
export const v4Digest=hash(JSON.stringify(tabs.map(tab=>[tab,v4Headers(tab)])));
export const v3Headers=(tab:Tab)=>v4Headers(tab).filter(k=>tab!=="FocusSessions" || k!=="taskId");
export const v3Digest=hash(JSON.stringify(tabs.map(tab=>[tab,v3Headers(tab)])));
export const v2Headers=(tab:Tab)=>v3Headers(tab).filter(k=>tab!=="Events" || k!=="color");
export const v2Digest=hash(JSON.stringify(tabs.map(tab=>[tab,v2Headers(tab)])));
export const legacyHeaders=(tab:Tab)=>v2Headers(tab).filter(k=>
  !(tab==="Subjects" && k==="notes") && !(tab==="Schedules" && (k==="notes" || k==="classType")));
export const legacyDigest=hash(JSON.stringify(tabs.map(tab=>[tab,legacyHeaders(tab)])));

export class StoreError extends Error {
  status:number;
  constructor(status:number,code:string) {super(code);this.status=status;}
}
export function check(ok:unknown,code="INVALID_RECORD",status=503):asserts ok {
  if (!ok) throw new StoreError(status,code);
}

export function parseRow<K extends Tab>(tab:K,value:unknown):Row<K> {
  const result=schema[tab].safeParse(value);
  check(result.success && result.data.createdAt<=result.data.updatedAt);
  return result.data as Row<K>;
}
export function decodeRow<K extends Tab>(tab:K,cells:unknown[]):Row<K> {
  const keys=headers(tab);
  check(cells.length<=keys.length);
  const row:Record<string,unknown>={};
  keys.forEach((key,i)=>{
    const cell=cells[i];
    if (key==="segments") {
      check(typeof cell==="string");
      try {row[key]=JSON.parse(cell);} catch {throw new StoreError(503,"INVALID_RECORD");}
    } else row[key]=cell==="" || cell===undefined ? null : cell;
  });
  return parseRow(tab,row);
}

export function encodeRow<K extends Tab>(tab:K,row:Row<K>):Cell[] {
  const data:Record<string,unknown>=parseRow(tab,row);
  return headers(tab).map(k=>k==="segments"?JSON.stringify(data[k]):(data[k]??"") as Cell);
}

// UUIDv5, URL namespace. Tuple encoding avoids ambiguous concatenations.
export function logicalId(book:string,tab:Tab,...parts:string[]) {
  const b=createHash("sha1").update(Buffer.from("6ba7b8119dad11d180b400c04fd430c8","hex"))
    .update(JSON.stringify(["bloom-v1",book,tab,...parts])).digest();
  b[6]=(b[6]&15)|80;
  b[8]=(b[8]&63)|128;
  return [b.subarray(0,4),b.subarray(4,6),b.subarray(6,8),b.subarray(8,10),b.subarray(10,16)].map(x=>x.toString("hex")).join("-");
}
export function naturalKey(book:string,tab:Tab,row:Record<string,unknown>) {
  switch(tab) {
    case "Profile":case "Settings":return logicalId(book,tab);
    case "SchemaMeta":return logicalId(book,tab,String(row.migrationKey));
    case "PushSubscriptions":return row.id; // Verified against decrypted endpoint before delivery.
    case "ScheduleExceptions":return logicalId(book,tab,String(row.scheduleId),String(row.originalDate));
    case "NotificationLog":return logicalId(book,tab,String(row.subscriptionId),String(row.kind),String(row.windowKey));
    default:return row.id;
  }
}
