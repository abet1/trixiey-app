import { sheets } from "../src/server/google/sheets.ts";
import { initialize } from "../src/server/repositories/initialize.ts";
import { StoreError } from "../src/server/repositories/schema.ts";
import { personalization as profile } from "../config/personalization.ts";

try {
  if (process.argv[2]!==process.env.BLOOM_ENV || !process.argv[2]) throw new StoreError(503,"SPECIFY_MATCHING_ENVIRONMENT");
  const production=process.argv[2]==="production";
  const flag=process.argv[3];
  if(process.argv.length>4 || (flag && (!production || flag!=="--apply")))
    throw new StoreError(400,"INVALID_ARGUMENT");
  const mode=production?(flag?"apply":"preview"):"development";
  const plan=await initialize(sheets(process.env),profile.nickname,profile.name,profile.degree,profile.timezone,mode);
  if(mode==="preview") console.log("Production preview only. No changes made.",plan);
  else console.log("All 14 Bloom worksheets validated.");
} catch(error) {
  console.error(error instanceof StoreError ? error.message : "Initialization failed. Check private configuration and schema.");
  process.exitCode=1;
}
