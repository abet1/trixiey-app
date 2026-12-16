import { NextResponse } from "next/server";
import { identityConfig, issue, verify } from "@/server/auth/policy";
import { principal } from "@/server/auth/session";
import { sheets } from "@/server/google/sheets";

const headers={"Cache-Control":"private, no-store","Vary":"Cookie"};
const denied=(status:number)=>new Response(null,{status,headers});

export async function GET() {
  const owner=await principal();
  return owner ? Response.json({expires:new Date(owner.expires).toISOString()},{headers}) : denied(401);
}

async function change(request:Request) {
  const policy=identityConfig(process.env);
  if (!policy) return denied(503);
  if (request.headers.get("origin")!==policy.origin) return denied(403);
  const forget=request.method==="DELETE";
  if (!forget) {
    const invite=verify(policy,"invite",request.headers.get("x-bloom-invite")??"");
    if (!invite) return denied(403);
    try {
      await sheets(process.env).claimInvite(invite.sid);
    } catch { return denied(503); }
  }
  const token=forget ? {value:"",expires:0} : issue(policy,"device");
  const res=new NextResponse(null,{status:204,headers});
  res.cookies.set(policy.cookie,token.value,{
    httpOnly:true,secure:policy.secure,sameSite:"lax",path:"/",expires:new Date(token.expires),
  });
  return res;
}
export {change as POST,change as DELETE};
