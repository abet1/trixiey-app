import {randomBytes,randomUUID} from "node:crypto";
import {NextRequest} from "next/server";
import {generateVAPIDKeys} from "web-push";
import {afterEach,expect,it,vi} from "vitest";
import {defaults} from "@/domain/reminders";
import {Worksheet} from "@/server/repositories/workbook";
import {pushApi,scheduled} from "@/server/push/api";
import {authorizeScheduler,pushConfig,session} from "@/server/push/config";
import {deliver,dispatch,send,testDevice} from "@/server/push/delivery";
import {subscribe,delivery,retire,unseal} from "@/server/push/subscriptions";
import * as google from "@/server/google/sheets";
import {fake,init} from "../fixtures/sheets";

const keys=generateVAPIDKeys();
const env={APP_ORIGIN:"http://localhost:3000",BLOOM_ENV:"development",VERCEL_ENV:undefined,
  BLOOM_DEVICE_SECRET:"a".repeat(64),PUSH_STORAGE_KEY:"b".repeat(64),PUSH_ACCESS_KEY:"c".repeat(64),
  CRON_SECRET:"d".repeat(64),SCRIPT_DISPATCH_SECRET:"e".repeat(64),VAPID_SUBJECT:"mailto:test@example.org",
  NEXT_PUBLIC_VAPID_PUBLIC_KEY:keys.publicKey,VAPID_PRIVATE_KEY:keys.privateKey};
const c=pushConfig({...process.env,...env})!;
const now=new Date("2027-01-01T00:00:00Z");
const item={kind:"digest",key:"2027-01-01",route:"/",body:"Fixture only",ttl:60} as const;
function device(){
  return {choices:defaults,subscription:{endpoint:"https://web.push.apple.com/"+randomUUID(),
    keys:{auth:randomBytes(16).toString("base64url"),p256dh:generateVAPIDKeys().publicKey}}};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();});

it("requires push authentication and same origin even when the planner opens directly",async()=>{
  for(const [name,value] of Object.entries(env)) vi.stubEnv(name,value);
  const post=(key:string,origin=c.origin)=>new NextRequest(c.origin+"/api/v1/notifications",{
    method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({key})});
  for(const action of ["test","save","disable"] as const) expect((await pushApi(post(""),action)).status).toBe(401);
  expect((await pushApi(post(c.access,"https://elsewhere.example"),"unlock")).status).toBe(403);
  expect((await pushApi(post("wrong"),"unlock")).status).toBe(401);
  const result=await pushApi(post(c.access),"unlock");
  expect(result.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  const token=result.cookies.get(c.cookie)!.value;
  expect(session(c,token)).toBe("new");
  expect(session(c,token+"x")).toBeNull();
  expect(session(c,token,Date.now()+91*86400000)).toBeNull();
  expect(pushConfig({...process.env,...env,CRON_SECRET:c.access})).toBeNull();
});

it("separates scheduler credentials and rejects stale or malformed slots",()=>{
  const ms=now.getTime();
  const slot=Math.floor(ms/900000);
  const req=(secret:string,method="POST",delta=0)=>new Request(c.origin,{method,headers:{
    authorization:"Bearer "+secret,"x-bloom-time":String(ms+delta),"x-bloom-request":String(slot)}});
  expect(authorizeScheduler(c,req(c.cron!,"GET"),ms)).toBe(Math.floor(ms/86400000));
  expect(authorizeScheduler(c,req(c.script!),ms)).toBe(slot);
  expect(()=>authorizeScheduler(c,req(c.cron!),ms)).toThrow("UNAUTHORIZED");
  expect(()=>authorizeScheduler(c,req(c.script!,"GET"),ms)).toThrow("UNAUTHORIZED");
  expect(()=>authorizeScheduler(c,req(c.script!,"POST",-300001),ms)).toThrow("STALE_REQUEST");
  expect(()=>authorizeScheduler(c,req(c.script!,"POST",-1),ms)).toThrow("STALE_REQUEST");
});

it("validates providers and encrypts keys and preferences, including authenticated row binding",async()=>{
  const {client,grids}=fake();
  await init(client);
  const input=device();
  for(const endpoint of ["https://localhost/x","https://web.push.apple.com.evil.example/x","https://example.org@fcm.googleapis.com/x","http://fcm.googleapis.com/x"]){
    expect(delivery.safeParse({...input,subscription:{...input.subscription,endpoint}}).success).toBe(false);
  }
  const row=await subscribe(client,c,input,now);
  const raw=JSON.stringify(grids.get("PushSubscriptions"));
  for(const value of [input.subscription.endpoint,input.subscription.keys.auth,input.subscription.keys.p256dh,"assignments"])
    expect(raw).not.toContain(value);
  expect(unseal(c,client.book,row)).toEqual(input);
  expect(()=>unseal(c,client.book,{...row,id:randomUUID()})).toThrow();
  await retire(client,row,now);
  expect((await new Worksheet(client,"PushSubscriptions").get(row.id))?.endpoint).toBeNull();
});

it("produces an encrypted Web Push request with VAPID, no redirects and bounded TTL",async()=>{
  const fetch=vi.fn().mockResolvedValue(new Response(null,{status:201}));
  vi.stubGlobal("fetch",fetch);
  const target=device().subscription;
  expect(await send(target,item,"stale",c,Date.now()-1)).toBe("skipped");
  expect(fetch).not.toHaveBeenCalled();
  expect(await send(target,item,"unique",c,Date.now()+65000)).toBe(201);
  const [url,options]=fetch.mock.calls[0];
  const headers=new Headers(options.headers);
  expect(url).toBe(target.endpoint);
  expect(options.redirect).toBe("error");
  expect(headers.get("Authorization")).toMatch(/^vapid /i);
  expect(headers.get("TTL")).toBe("60");
  expect(headers.get("Content-Encoding")).toBe("aes128gcm");
  expect(Buffer.from(options.body).toString()).not.toContain(item.body);
});

it("deduplicates schedules and removes expired subscriptions across multiple devices",async()=>{
  const {client}=fake();
  await init(client);
  const devices=new Worksheet(client,"PushSubscriptions");
  const a=device(),b=device(),d=device();
  await subscribe(client,c,a,now);
  const gone=await subscribe(client,c,b,now);
  const old=await subscribe(client,c,{...d,subscription:{...d.subscription,expirationTime:now.getTime()+1}},now);
  const push=vi.fn(async(target:typeof a.subscription)=>target.endpoint===a.subscription.endpoint?201:410);
  const later=new Date(now.getTime()+500);
  expect(await dispatch(client,c,"daily",123,later,push)).toMatchObject({accepted:1,expired:2});
  expect(await dispatch(client,c,"daily",123,later,push)).toMatchObject({replayed:true});
  expect(await dispatch(client,c,"daily",124,later,push)).toMatchObject({skipped:1});
  expect(push).toHaveBeenCalledTimes(2);
  for(const row of [gone,old]) expect((await devices.get(row.id))?.endpoint).toBeNull();
});

it("reserves before dispatch and never blindly resends an ambiguous outcome",async()=>{
  const {client}=fake();
  await init(client);
  const row=await subscribe(client,c,device(),now);
  const push=vi.fn().mockRejectedValue(Error("lost response"));
  expect(await deliver(client,c,row,item,now,push)).toBe("failed");
  expect(await deliver(client,c,row,item,now,push)).toBe("duplicate");
  expect(push).toHaveBeenCalledOnce();
  const test=vi.fn().mockResolvedValue(201),id=randomUUID();
  expect(await testDevice(client,c,row,id,now,test)).toBe("accepted");
  expect(await testDevice(client,c,row,id,now,test)).toBe("accepted");
  await expect(testDevice(client,c,row,randomUUID(),now,test)).rejects.toThrow("WAIT_ONE_MINUTE");
  await expect(testDevice(client,c,row,randomUUID(),new Date("2027-01-01T15:00Z"),test)).rejects.toThrow("QUIET");
  expect(test).toHaveBeenCalledOnce();
});

it("authorizes only the bound subscription for tests and retires it on disable",async()=>{
  for(const [name,value] of Object.entries(env)) vi.stubEnv(name,value);
  const {client}=fake();
  await init(client);
  vi.spyOn(google,"sheets").mockReturnValue(client);
  const fetch=vi.fn().mockResolvedValue(new Response(null,{status:201}));
  vi.stubGlobal("fetch",fetch);
  const request=(token:string,body?:unknown)=>new NextRequest(c.origin+"/api/v1/push/test",{
    method:body?"POST":"DELETE",headers:{origin:c.origin,cookie:c.cookie+"="+token,"content-type":"application/json"},
    body:body?JSON.stringify(body):undefined});
  const unlock=await pushApi(request("",{key:c.access}),"unlock");
  const fresh=unlock.cookies.get(c.cookie)!.value;
  const requestId=randomUUID();
  expect((await pushApi(request(fresh,{requestId}),"test")).status).toBe(410);
  const input=device();
  const saved=await pushApi(request(fresh,{...input,choices:{...input.choices,quiet:false}}),"save");
  const token=saved.cookies.get(c.cookie)!.value;
  expect(await saved.text()).not.toContain(input.subscription.endpoint);
  expect((await pushApi(request(token,{requestId,body:"override"}),"test")).status).toBe(422);
  for(let i=0;i<2;i++) expect((await pushApi(request(token,{requestId}),"test")).status).toBe(200);
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch.mock.calls[0][0]).toBe(input.subscription.endpoint);
  expect((await pushApi(request(token),"disable")).status).toBe(200);
  expect((await pushApi(request(token,{requestId}),"test")).status).toBe(410);
});

it("accepts an empty authenticated trigger once, rejects cookies, request bodies and stale replays",async()=>{
  for(const [name,value] of Object.entries(env)) vi.stubEnv(name,value);
  const {client}=fake();
  await init(client);
  vi.spyOn(google,"sheets").mockReturnValue(client);
  const ms=Date.now();
  const url=c.origin+"/api/v1/internal/dispatch-script";
  const trigger=(body:string)=>scheduled(new Request(url,{method:"POST",body,headers:{
    authorization:"Bearer "+c.script,"x-bloom-time":String(ms),"x-bloom-request":String(Math.floor(ms/900000))}}));
  expect((await scheduled(new Request(url,{method:"POST",headers:{cookie:"bloom-push=fixture"}}))).status).toBe(401);
  expect((await trigger("payload")).status).toBe(400);
  expect((await trigger("")).status).toBe(200);
  expect(await (await trigger("")).json()).toMatchObject({replayed:true});
});
