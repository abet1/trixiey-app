import "server-only";
import {randomUUID} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import type {Grid,Sheets} from "../google/sheets.ts";
import {check,decodeRow,digest,encodeRow,headers,legacyDigest,legacyHeaders,logicalId,tabs,v4Headers,v4Digest,v3Headers,v3Digest,v2Headers,v2Digest} from "./schema.ts";
import {decodeTable} from "./workbook.ts";

export async function migrate(client:Sheets,backup:(grids:Grid[])=>Promise<void>) {
  const titles=await client.titles();
  check(tabs.every(tab=>titles.includes(tab)),"INCOMPLETE_WORKBOOK");
  const grids=await client.read(tabs,true);
  function validate(copy:Grid[]) {
    tabs.forEach((tab,i)=>decodeTable(client.book,tab,copy[i]));
  }
  if (tabs.every((tab,i)=>isDeepStrictEqual(grids[i][0],headers(tab)))) {
    validate(grids);
    return false;
  }
  const next=structuredClone(grids);
  const fromV4=tabs.every((tab,i)=>isDeepStrictEqual(grids[i][0],v4Headers(tab)));
  const fromV3=tabs.every((tab,i)=>isDeepStrictEqual(grids[i][0],v3Headers(tab)));
  const fromV2=tabs.every((tab,i)=>isDeepStrictEqual(grids[i][0],v2Headers(tab)));
  const original=fromV4?v4Headers:fromV3?v3Headers:fromV2?v2Headers:legacyHeaders;
  tabs.forEach((tab,i)=>{
    const keys=original(tab);
    check(isDeepStrictEqual(grids[i][0],keys) && grids[i].every(row=>row.length<=keys.length),"INCOMPATIBLE_SCHEMA");
    next[i][0]=headers(tab);
  });
  const history=next[tabs.indexOf("SchemaMeta")];
  check(history.length>=2 && history.length<=(fromV4?5:fromV3?4:fromV2?3:2),"INCOMPATIBLE_SCHEMA");
  const old=decodeRow("SchemaMeta",history[history.length-1]);
  check(fromV4 ? old.version===4 && old.headerDigest===v4Digest && old.migrationKey==="focus-v4"
    : fromV3 ? old.version===3 && old.headerDigest===v3Digest && old.migrationKey==="calendar-v3"
    : fromV2 ? old.version===2 && old.headerDigest===v2Digest && old.migrationKey==="academics-v2"
    : old.version===1 && old.headerDigest===legacyDigest && old.migrationKey==="initial-v1","INCOMPATIBLE_SCHEMA");
  const now=new Date().toISOString();
  const row=encodeRow("SchemaMeta",{id:logicalId(client.book,"SchemaMeta","personalization-v5"),
    version:5,migrationKey:"personalization-v5",headerDigest:digest,appliedAt:now,
    revision:1,createdAt:now,updatedAt:now,lastMutationId:randomUUID()});
  history.push(row);
  validate(next);
  await backup(grids);
  check(isDeepStrictEqual(await client.read(tabs,true),grids),"CONCURRENT_CHANGE");
  await client.update([
    ...tabs.filter(tab=>!isDeepStrictEqual(original(tab),headers(tab)))
      .map(tab=>({range:tab+"!A1",values:[headers(tab)]})),
    {range:"SchemaMeta!A"+history.length,values:[row]},
  ]);
  check(isDeepStrictEqual(await client.read(tabs,true),next),"VERIFY_MIGRATION");
  return true;
}
