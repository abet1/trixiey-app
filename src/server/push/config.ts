import "server-only";
import {createECDH,createHmac,timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {workspacePolicy} from "../auth/policy";
import {check} from "../repositories/schema";

export function equal(a:string,b:string) {
  const x=Buffer.from(a),y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}

export function pushConfig(env:NodeJS.ProcessEnv) {
  const policy=workspacePolicy(env);
  const {NEXT_PUBLIC_VAPID_PUBLIC_KEY:publicKey,VAPID_PRIVATE_KEY:privateKey,VAPID_SUBJECT:subject,
    PUSH_STORAGE_KEY:storage,PUSH_ACCESS_KEY:access,CRON_SECRET:cron,SCRIPT_DISPATCH_SECRET:script}=env;
  if(!policy || !publicKey || !privateKey || !subject || !storage || !access ||
     !/^[a-f0-9]{64}$/.test(storage) || !/^[a-f0-9]{64}$/.test(access) ||
     !/^[\w-]{43}$/.test(privateKey) || !/^mailto:/i.test(subject) ||
     !z.email().safeParse(subject.slice(7)).success || subject.endsWith(".invalid")) return null;
  const keys=[access,storage,policy.secret,privateKey,cron,script].filter(Boolean);
  if(new Set(keys).size!==keys.length) return null;
  try {
    const pair=createECDH("prime256v1");
    pair.setPrivateKey(Buffer.from(privateKey,"base64url"));
    if(pair.getPublicKey().toString("base64url")!==publicKey) return null;
  } catch {return null;}
  const secure=policy.origin.startsWith("https:");
  return {origin:policy.origin,stage:policy.environment,storage,access,cron,script,secure,
    cookie:secure?"__Host-bloom-push":"bloom-push",vapid:{publicKey,privateKey,subject}};
}
export type Config=NonNullable<ReturnType<typeof pushConfig>>;

export function sign(c:Config,id:string,expires:number) {
  const mac=createHmac("sha256",c.storage).update(JSON.stringify([c.origin,c.stage,c.access,id,expires])).digest("base64url");
  return id+"."+expires+"."+mac;
}
export function session(c:Config,cookie:string,now=Date.now()) {
  const [id,expires]=cookie.split(".");
  return (id==="new" || z.uuid().safeParse(id).success) && Number(expires)>now &&
    equal(cookie,sign(c,id,Number(expires)))?id:null;
}

export function authorizeScheduler(c:Config,request:Request,now:number) {
  const daily=request.method==="GET";
  const secret=daily?c.cron:c.script;
  check(secret && /^[a-f0-9]{64}$/.test(secret) &&
    equal(request.headers.get("authorization")??"","Bearer "+secret),"UNAUTHORIZED",401);
  check((daily || request.method==="POST") && !new URL(request.url).search,"INVALID_REQUEST",400);
  if(daily) {
    // The Hobby job may arrive anywhere in its scheduled UTC hour.
    check(new Date(now).getUTCHours()===0,"STALE_REQUEST",400);
    return Math.floor(now/86400000);
  }
  const timestamp=request.headers.get("x-bloom-time")??"";
  const slot=Math.floor(Number(timestamp)/900000);
  check(/^\d{13}$/.test(timestamp) && Math.abs(now-Number(timestamp))<=300000 &&
    request.headers.get("x-bloom-request")===String(slot),"STALE_REQUEST",400);
  return slot;
}
