import "server-only";
import {createCipheriv,createDecipheriv,createHash,ECDH,randomBytes,randomUUID} from "node:crypto";
import {z} from "zod";
import {check,logicalId,time,type Row} from "../repositories/schema";
import {Worksheet} from "../repositories/workbook";
import type {Sheets} from "../google/sheets";
import type {Config} from "./config";

export const choices=z.strictObject({
  daily:z.boolean(),assignments:z.boolean(),exams:z.boolean(),classes:z.boolean(),encourage:z.boolean(),
  detailed:z.boolean(),quiet:z.boolean(),from:time,until:time,
}).refine(p=>!p.quiet || p.from!==p.until);

export function allowedEndpoint(value:string) {
  const u=URL.parse(value);
  if(!u || u.protocol!=="https:" || u.username || u.password || u.port || u.hash ||
    u.href!==value || u.pathname.length<2) return false;
  return ["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(u.hostname) ||
    /^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname);
}

export const subscription=z.strictObject({
  endpoint:z.string().max(2048).refine(allowedEndpoint),
  expirationTime:z.number().int().positive().max(8640000000000000).nullish(),
  keys:z.strictObject({
    auth:z.base64url().length(22),
    p256dh:z.base64url().length(87).refine(value=>{
      try {
        const key=Buffer.from(value,"base64url");
        const point=ECDH.convertKey(key,"prime256v1");
        return key[0]===4 && Buffer.isBuffer(point) && point.equals(key);
      } catch {return false;}
    }),
  }),
});
export const delivery=z.strictObject({subscription,choices});
export type Delivery=z.infer<typeof delivery>;
export type Device=Row<"PushSubscriptions">;
export function deviceId(book:string,endpoint:string) {
  return logicalId(book,"PushSubscriptions",createHash("sha256").update(endpoint).digest("hex"));
}
export const expired=(row:Device,now:Date)=>!!row.disabledAt || !!row.expiresAt && Date.parse(row.expiresAt)<=now.getTime();

export function unseal(c:Config,book:string,row:Device) {
  check(row.endpoint);
  const bytes=Buffer.from(row.endpoint.slice(8),"base64url");
  const cipher=createDecipheriv("aes-256-gcm",Buffer.from(c.storage,"hex"),bytes.subarray(0,12));
  cipher.setAAD(Buffer.from(row.id));
  cipher.setAuthTag(bytes.subarray(12,28));
  const value=delivery.parse(JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString()));
  check(deviceId(book,value.subscription.endpoint)===row.id);
  return value;
}

export function stamp(id:string,now:Date,old?:{createdAt:string;revision:number}) {
  const updatedAt=now.toISOString();
  return {id,createdAt:old?.createdAt??updatedAt,updatedAt,lastMutationId:randomUUID(),revision:(old?.revision??0)+1};
}

export async function subscribe(client:Sheets,c:Config,input:Delivery,now:Date) {
  const value=delivery.parse(input);
  const ends=value.subscription.expirationTime;
  check(!ends || ends>now.getTime(),"EXPIRED",410);
  const id=deviceId(client.book,value.subscription.endpoint);
  const sheet=new Worksheet(client,"PushSubscriptions");
  const old=await sheet.get(id);
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",Buffer.from(c.storage,"hex"),iv);
  cipher.setAAD(Buffer.from(id));
  const bytes=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);
  const sealed=Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString("base64url");
  return sheet.put({...stamp(id,now,old),endpoint:"sealed1."+sealed,auth:null,p256dh:null,
    expiresAt:ends?new Date(ends).toISOString():null,disabledAt:null},old?.revision??null);
}

export async function retire(client:Sheets,row:Device,now:Date) {
  if(row.disabledAt) return;
  await new Worksheet(client,"PushSubscriptions").put({...stamp(row.id,now,row),endpoint:null,
    auth:null,p256dh:null,expiresAt:null,disabledAt:now.toISOString()},row.revision);
}
