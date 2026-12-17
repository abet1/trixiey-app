import "server-only";
import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {sheets} from "../google/sheets";
import {check,StoreError} from "../repositories/schema";
import {Worksheet} from "../repositories/workbook";
import {authorizeScheduler,equal,pushConfig,session,sign} from "./config";
import {delivery,expired,retire,subscribe,unseal} from "./subscriptions";
import {dispatch,testDevice} from "./delivery";

const headers={"Cache-Control":"private, no-store","Vary":"Cookie"};
function json(data:object,status=200) {
  return NextResponse.json(data,{status,headers});
}
function failure(error:unknown) {
  return error instanceof StoreError ? json({error:error.message},error.status) : json({error:"UNAVAILABLE"},503);
}

async function input<T>(request:Request,schema:z.ZodType<T>) {
  check(request.headers.get("content-type")?.split(";")[0]==="application/json","JSON_REQUIRED",415);
  const reader=request.body?.getReader();
  check(reader,"INVALID_INPUT",400);
  const chunks:Uint8Array[]=[];
  let size=0;
  while(true) {
    const {value,done}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    check(size<=8192,"TOO_LARGE",413);
    chunks.push(value);
  }
  let value:unknown;
  try {value=JSON.parse(Buffer.concat(chunks).toString());} catch {throw new StoreError(400,"INVALID_INPUT");}
  const parsed=schema.safeParse(value);
  check(parsed.success,"INVALID_INPUT",422);
  return parsed.data;
}

export async function pushApi(request:NextRequest,action:"status"|"unlock"|"save"|"disable"|"test") {
  try {
    const c=pushConfig(process.env);
    if(!c) return action==="status"?json({configured:false}):json({error:"NOT_CONFIGURED"},503);
    const now=new Date();
    if(action!=="status") check(request.headers.get("origin")===c.origin,"FORBIDDEN",403);
    const id=session(c,request.cookies.get(c.cookie)?.value??"");
    const unlocked=(device:string,options:object={})=>{
      const response=json({configured:true,unlocked:true,publicKey:c.vapid.publicKey,...options});
      const expires=new Date(now.getTime()+90*86400000);
      response.cookies.set(c.cookie,sign(c,device,expires.getTime()),{expires,httpOnly:true,secure:c.secure,path:"/",sameSite:"strict"});
      return response;
    };
    if(action==="unlock") {
      const {key}=await input(request,z.strictObject({key:z.string().max(128)}));
      check(equal(key,c.access),"INVALID_KEY",401);
      return unlocked(id??"new");
    }
    if(action==="status" && !id) return json({configured:true,unlocked:false});
    check(id,"UNAUTHORIZED",401);
    const ready={configured:true,unlocked:true,publicKey:c.vapid.publicKey};
    if(action==="status" && id==="new") return json(ready);
    if(action==="test" && id==="new") return json({error:"EXPIRED"},410);
    const client=sheets(process.env);
    await client.titles();
    const sheet=new Worksheet(client,"PushSubscriptions");
    const current=id==="new"?undefined:await sheet.get(id);
    if(action==="disable") {
      if(current) await retire(client,current,now);
      const response=json({disabled:true});
      response.cookies.set(c.cookie,"",{maxAge:0,httpOnly:true,secure:c.secure,path:"/",sameSite:"strict"});
      return response;
    }
    if(action==="save") {
      const value=await input(request,delivery);
      const row=await subscribe(client,c,value,now);
      if(current && current.id!==row.id) await retire(client,current,now);
      return unlocked(row.id,{enabled:true,choices:value.choices});
    }
    if(!current || expired(current,now)) {
      if(current) await retire(client,current,now);
      if(action==="test") return json({error:"EXPIRED"},410);
      return json({...ready,enabled:false});
    }
    if(action==="status") return json({...ready,enabled:true,choices:unseal(c,client.book,current).choices});
    const {requestId}=await input(request,z.strictObject({requestId:z.uuid()}));
    const result=await testDevice(client,c,current,requestId,now);
    return result==="accepted"?json({accepted:true}):json({error:result.toUpperCase()},result==="expired"?410:503);
  } catch(error) {return failure(error);}
}

export async function scheduled(request:Request) {
  try {
    const c=pushConfig(process.env);
    check(c,"UNAVAILABLE",503);
    const now=new Date();
    const slot=authorizeScheduler(c,request,now.getTime());
    // Next may represent a zero-length POST as an empty stream.
    if(request.body) {
      const reader=request.body.getReader();
      try {
        while(true) {
          const {done,value}=await reader.read();
          if(done) break;
          check(value.byteLength===0,"INVALID_REQUEST",400);
        }
      }
      finally {reader.releaseLock();}
    }
    const source=request.method==="GET"?"daily":"script";
    const counts=await dispatch(sheets(process.env),c,source,slot,now);
    return json(counts);
  } catch(error) {return failure(error);}
}
