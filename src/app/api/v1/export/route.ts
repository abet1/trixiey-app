import {createHash,timingSafeEqual} from "node:crypto";
import {workspacePolicy} from "@/server/auth/policy";
import {sheets} from "@/server/google/sheets";
import {exportPlanner} from "@/server/repositories/export";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function POST(request:Request) {
  const headers=new Headers({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
    "Vary":"Authorization, Origin","Referrer-Policy":"no-referrer"});
  const reject=(status:number)=>Response.json({error:"EXPORT_UNAVAILABLE"},{status,headers});
  const policy=workspacePolicy(process.env);
  const digest=process.env.BLOOM_EXPORT_KEY_HASH;
  if(!policy || !digest || !/^[a-f0-9]{64}$/.test(digest)) return reject(503);
  if(request.headers.get("origin")!==policy.origin || new URL(request.url).search) return reject(403);
  // Verify freshly supplied proof on every download. Planner access, alert
  // cookies and scheduler credentials never grant access to unreleased letters.
  const key=request.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if(!key || !timingSafeEqual(createHash("sha256").update(key).digest(),Buffer.from(digest,"hex")) ||
    [policy.secret,process.env.PUSH_ACCESS_KEY,process.env.PUSH_STORAGE_KEY,
     process.env.CRON_SECRET,process.env.SCRIPT_DISPATCH_SECRET].includes(key)) return reject(401);
  try {
    const data=await exportPlanner(sheets(process.env));
    const json=JSON.stringify(data);
    if(Buffer.byteLength(json)>4_000_000) return reject(413);
    headers.set("Content-Disposition",'attachment; filename="bloom-export-'+data.generatedAt.slice(0,10)+'.json"');
    headers.set("Content-Type","application/json; charset=utf-8");
    return new Response(json,{headers});
  } catch {return reject(503);}
}
