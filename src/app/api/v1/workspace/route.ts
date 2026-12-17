import {workspacePolicy,writeProof} from "@/server/auth/policy";
import { sheets } from "@/server/google/sheets";
import { planner,project,rows } from "@/server/repositories/planner";
import { mutation,persist,OverlapError } from "@/server/repositories/mutations";
import { check,id,StoreError } from "@/server/repositories/schema";

export const runtime="nodejs";
export const dynamic="force-dynamic";

async function handle(request:Request) {
  const headers=new Headers({"Cache-Control":"private, no-store"});
  try {
    const owner=workspacePolicy(process.env);
    check(owner,"CONFIGURATION_REQUIRED",503);
    const proof=writeProof(owner,process.env.BLOOM_SPREADSHEET_ID??"");
    const client=()=>sheets(process.env);
    const namespace=(db:Awaited<ReturnType<typeof planner>>)=>owner.environment+"."+rows(db.Profile)[0].id;
    if (request.method==="POST") {
      check(request.headers.get("origin")===owner.origin && request.headers.get("x-bloom-csrf")===proof,"FORBIDDEN",403);
      check(request.headers.get("content-type")?.split(";")[0].trim()==="application/json","JSON_REQUIRED",415);
      const key=id.safeParse(request.headers.get("idempotency-key"));
      check(key.success,"IDEMPOTENCY_REQUIRED",428);
      const match=request.headers.get("if-match")?.match(/^"([1-9]\d*)"$/);
      check(match ? !request.headers.has("if-none-match") && Number.isSafeInteger(Number(match[1]))
        : !request.headers.has("if-match") && request.headers.get("if-none-match")==="*","PRECONDITION_REQUIRED",428);
      const reader=request.body?.getReader();
      check(reader,"MALFORMED",400);
      let size=0;
      const chunks:Uint8Array[]=[];
      while (true) {
        const {value,done}=await reader.read();
        if (done) break;
        size+=value.byteLength;
        check(size<=65536,"TOO_LARGE",413);
        chunks.push(value);
      }
      let input:unknown;
      try {input=JSON.parse(Buffer.concat(chunks).toString());} catch {throw new StoreError(400,"MALFORMED");}
      const command=mutation.safeParse(input);
      check(command.success,"INVALID_INPUT",422);
      const store=client();
      const db=await planner(store);
      if (command.data.key==="sessions") check(request.headers.get("x-bloom-owner")===namespace(db),"WRONG_WORKSPACE",403);
      await persist(store,db,command.data,match?Number(match[1]):null,key.data);
      return Response.json({data:project(db),timerOwner:namespace(db),zone:rows(db.Profile)[0].timezone,csrf:proof},{headers});
    }
    const db=await planner(client());
    return Response.json({data:project(db),timerOwner:namespace(db),zone:rows(db.Profile)[0].timezone,csrf:proof},{headers});
  } catch(error) {
    const fault=error instanceof StoreError?error:new StoreError(503,"SERVICE_UNAVAILABLE");
    if (fault.status===429) headers.set("Retry-After","60");
    const conflict=fault instanceof OverlapError ? fault.conflict : undefined;
    return Response.json({error:{code:fault.message,conflict,requestId:crypto.randomUUID()}},{status:fault.status,headers});
  }
}
export {handle as GET,handle as POST};
