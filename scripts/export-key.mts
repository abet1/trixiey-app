import {randomBytes,createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";

const key=randomBytes(32).toString("hex");
const hash=createHash("sha256").update(key).digest("hex");
const path=".private/export-"+Date.now()+".txt";
await mkdir(".private",{recursive:true,mode:0o700});
await writeFile(path,"Owner download key (keep private)\n"+key+"\n\nServer setting\nBLOOM_EXPORT_KEY_HASH="+hash+"\n",
  {flag:"wx",mode:0o600});
console.log("Saved owner key and server hash to "+path+". Configure only the hash on the server.");
