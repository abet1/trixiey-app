import {it,expect} from "vitest";
import {workspacePolicy,writeProof} from "@/server/auth/policy";

it("requires a configured workspace and isolates write proofs by origin, environment and workbook",()=>{
  const env={...process.env,VERCEL_ENV:undefined,BLOOM_ENV:"production",
    APP_ORIGIN:"https://example.invalid",BLOOM_DEVICE_SECRET:"b".repeat(64)};
  const policy=workspacePolicy(env)!;
  expect(workspacePolicy({...env,BLOOM_DEVICE_SECRET:undefined})).toBeNull();
  expect(workspacePolicy({...env,APP_ORIGIN:"http://localhost:3000"})).toBeNull();
  expect(workspacePolicy({...env,VERCEL_ENV:"preview"})).toBeNull();
  const proof=writeProof(policy,"fixture");
  expect(writeProof(policy,"fixture")).toBe(proof);
  expect(writeProof(policy,"other")).not.toBe(proof);
  expect(writeProof({...policy,secret:"c".repeat(64)},"fixture")).not.toBe(proof);
  expect(writeProof({...policy,origin:"https://other.invalid"},"fixture")).not.toBe(proof);
  expect(writeProof({...policy,environment:"development"},"fixture")).not.toBe(proof);
});
