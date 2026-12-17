import {generateVAPIDKeys} from "web-push";
import {randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";

const pair=generateVAPIDKeys();
const secret=()=>randomBytes(32).toString("hex");
const file=".private/push-"+Date.now()+".env";
await mkdir(".private",{recursive:true,mode:0o700});
await writeFile(file,[
  "NEXT_PUBLIC_VAPID_PUBLIC_KEY="+pair.publicKey,
  "VAPID_PRIVATE_KEY="+pair.privateKey,
  "VAPID_SUBJECT=mailto:replace@example.invalid",
  "PUSH_ACCESS_KEY="+secret(),
  "PUSH_STORAGE_KEY="+secret(),
  "CRON_SECRET="+secret(),
  "SCRIPT_DISPATCH_SECRET="+secret(),"",
].join("\n"),{flag:"wx",mode:0o600});
console.log("Saved new keys privately in "+file+". Replace the contact address before configuration.");
