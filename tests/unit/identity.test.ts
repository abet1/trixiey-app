import {it,expect} from "vitest";
import {identityConfig,issue,verify} from "@/server/auth/policy";

it("binds one purpose, environment, secret and origin with a finite expiry",()=>{
  const env={...process.env,VERCEL_ENV:undefined,BLOOM_ENV:"production",
    APP_ORIGIN:"https://example.invalid",BLOOM_DEVICE_SECRET:"b".repeat(64)};
  const policy=identityConfig(env)!;
  expect(identityConfig({...env,BLOOM_DEVICE_SECRET:undefined})).toBeNull();
  expect(identityConfig({...env,APP_ORIGIN:"http://localhost:3000"})).toBeNull();
  expect(identityConfig({...env,VERCEL_ENV:"preview"})).toBeNull();
  const invite=issue(policy,"invite");
  expect(verify(policy,"invite",invite.value)).toBeTruthy();
  expect(verify(policy,"device",invite.value)).toBeNull();
  expect(verify(policy,"invite",invite.value,invite.expires)).toBeNull();
  expect(verify(policy,"invite",invite.value+"0")).toBeNull();
  expect(verify({...policy,secret:"c".repeat(64)},"invite",invite.value)).toBeNull();
  expect(verify({...policy,origin:"https://other.invalid"},"invite",invite.value)).toBeNull();
});
