import {mkdir,writeFile} from "node:fs/promises";
import {sheets} from "../src/server/google/sheets.ts";
import {migrate} from "../src/server/repositories/migrate.ts";
import {check,StoreError,tabs} from "../src/server/repositories/schema.ts";

try {
  check(process.argv[2] && process.argv[2]===process.env.BLOOM_ENV,"SPECIFY_MATCHING_ENVIRONMENT");
  const changed=await migrate(sheets(process.env),async grids=>{
    await mkdir(".private",{recursive:true,mode:0o700});
    await writeFile(".private/before-personalization-"+Date.now()+".json",JSON.stringify({tabs,grids}),{flag:"wx",mode:0o600});
  });
  console.log(changed?"Migrated and verified workbook v5.":"Workbook already validated at v5.");
} catch(error) {
  console.error(error instanceof StoreError ? error.message : "Migration failed. Check private configuration.");
  process.exitCode=1;
}
