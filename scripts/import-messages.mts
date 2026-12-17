import {readFile} from "node:fs/promises";
import {sheets} from "../src/server/google/sheets.ts";
import {importMessages} from "../src/server/repositories/import-messages.ts";
import {check,StoreError} from "../src/server/repositories/schema.ts";

try {
  const [environment,flag,...extra]=process.argv.slice(2);
  check(environment && environment===process.env.BLOOM_ENV,"SPECIFY_MATCHING_ENVIRONMENT");
  check((!flag || flag==="--apply") && !extra.length,"UNEXPECTED_ARGUMENT");
  const input:unknown=JSON.parse(await readFile(".private/messages.json","utf8"));
  const count=await importMessages(sheets(process.env),input,flag==="--apply");
  console.log(flag ? "Changes verified" : "Preview only. Pending changes",count);
} catch(error) {
  console.error(error instanceof StoreError ? error.message : "Check .private/messages.json and the workbook configuration.");
  process.exitCode=1;
}
