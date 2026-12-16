import "server-only";
import {createHmac, randomUUID, timingSafeEqual} from "node:crypto";
import {z} from "zod";

const settings=z.object({
  APP_ORIGIN:z.url(),
  BLOOM_ENV:z.enum(["development","production"]),
  BLOOM_DEVICE_SECRET:z.string().regex(/^[0-9a-f]{64}$/),
});

export function identityConfig(env:NodeJS.ProcessEnv) {
  const parsed=settings.safeParse(env);
  if (!parsed.success) return null;
  const {APP_ORIGIN:origin,BLOOM_ENV:environment,BLOOM_DEVICE_SECRET:secret}=parsed.data;
  const url=new URL(origin);
  const secure=url.protocol==="https:";
  if (url.origin!==origin || (!secure && !(environment==="development" &&
      url.protocol==="http:" && ["localhost","127.0.0.1"].includes(url.hostname)))) return null;
  if (env.VERCEL_ENV && (env.VERCEL_ENV==="production")!==(environment==="production")) return null;
  return {origin,environment,secret,secure,cookie:secure?"__Host-bloom-device":"bloom-device"};
}
export type Policy=NonNullable<ReturnType<typeof identityConfig>>;
const lifetime={invite:86400,device:90*86400};
type Purpose=keyof typeof lifetime;

function signature(policy:Policy,purpose:Purpose,body:string) {
  return createHmac("sha256",policy.secret)
    .update(JSON.stringify(["bloom-v1",policy.origin,policy.environment,purpose,body])).digest("hex");
}

export function issue(policy:Policy,purpose:Purpose,now=Date.now()) {
  const expires=now+lifetime[purpose]*1000;
  const body=randomUUID()+"."+expires;
  return {value:body+"."+signature(policy,purpose,body),expires};
}

export function verify(policy:Policy,purpose:Purpose,value:string,now=Date.now()) {
  const [sid,end,mac,...extra]=value.split(".");
  if (extra.length || !z.uuidv4().safeParse(sid).success || !/^\d{13}$/.test(end) ||
      !/^[a-f0-9]{64}$/.test(mac) || Number(end)<=now) return null;
  const expected=signature(policy,purpose,sid+"."+end);
  if (!timingSafeEqual(Buffer.from(expected),Buffer.from(mac))) return null;
  return {sid,expires:Number(end),origin:policy.origin,environment:policy.environment};
}
