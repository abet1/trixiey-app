import "server-only";
import {createHmac} from "node:crypto";
import {z} from "zod";

const settings=z.object({
  APP_ORIGIN:z.url(),
  BLOOM_ENV:z.enum(["development","production"]),
  BLOOM_DEVICE_SECRET:z.string().regex(/^[0-9a-f]{64}$/),
});

export function workspacePolicy(env:NodeJS.ProcessEnv) {
  const parsed=settings.safeParse(env);
  if (!parsed.success) return null;
  const {APP_ORIGIN:origin,BLOOM_ENV:environment,BLOOM_DEVICE_SECRET:secret}=parsed.data;
  const url=new URL(origin);
  const secure=url.protocol==="https:";
  if (url.origin!==origin || (!secure && !(environment==="development" &&
      url.protocol==="http:" && ["localhost","127.0.0.1"].includes(url.hostname)))) return null;
  if (env.VERCEL_ENV && (env.VERCEL_ENV==="production")!==(environment==="production")) return null;
  return {origin,environment,secret};
}

// The proof guards against cross-site writes and stale clients pointed at a
// different workbook. Everyone opening this workspace receives it.
export function writeProof(policy:NonNullable<ReturnType<typeof workspacePolicy>>,book:string) {
  return createHmac("sha256",policy.secret)
    .update(JSON.stringify(["bloom-write-v1",policy.origin,policy.environment,book]))
    .digest("base64url");
}
