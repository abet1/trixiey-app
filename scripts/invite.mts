import { mkdir,writeFile } from "node:fs/promises";
import { identityConfig,issue } from "../src/server/auth/policy.ts";

const policy=identityConfig(process.env);
if (!policy) {
  console.error("Check APP_ORIGIN, BLOOM_ENV and BLOOM_DEVICE_SECRET.");
  process.exitCode=1;
} else {
  await mkdir(".private",{recursive:true,mode:0o700});
  const invite=issue(policy,"invite");
  const path=".private/invite-"+Date.now()+".txt";
  await writeFile(path,policy.origin+"/login#invite="+invite.value,{flag:"wx",mode:0o600});
  console.log("One-time link saved privately in "+path+". Expires in 24 hours.");
}
