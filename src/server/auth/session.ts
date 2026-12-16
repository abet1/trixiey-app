import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac } from "node:crypto";
import { identityConfig, verify } from "./policy";

export async function principal() {
  const jar=await cookies();
  const policy=identityConfig(process.env);
  if (!policy) return null;
  return verify(policy,"device",jar.get(policy.cookie)?.value??"");
}

export function csrf(owner:NonNullable<Awaited<ReturnType<typeof principal>>>) {
  return createHmac("sha256",process.env.BLOOM_DEVICE_SECRET!)
    .update(JSON.stringify(["workspace-v1",owner.origin,owner.environment,owner.sid]))
    .digest("base64url");
}

export async function requirePlanner() {
  if (!await principal()) redirect("/login");
}
