import { sheets } from "../src/server/google/sheets.ts";
import { initialize } from "../src/server/repositories/initialize.ts";
import { StoreError } from "../src/server/repositories/schema.ts";
import { personalization as profile } from "../config/personalization.ts";

try {
  if (process.argv[2]!==process.env.BLOOM_ENV || !process.argv[2]) throw new StoreError(503,"SPECIFY_MATCHING_ENVIRONMENT");
  await initialize(sheets(process.env),profile.nickname,profile.name,profile.degree);
  console.log("All 14 Bloom worksheets validated.");
} catch(error) {
  console.error(error instanceof StoreError ? error.message : "Initialization failed. Check private configuration and schema.");
  process.exitCode=1;
}
