import "server-only";
import { randomUUID } from "node:crypto";
import type { Sheets } from "../google/sheets.ts";
import {check,digest,encodeRow,headers,logicalId,tabs,type Tab} from "./schema.ts";
import {decodeTable,occupied,load} from "./workbook.ts";

export async function initialize(client:Sheets, nickname:string, displayName:string, program:string, timezone="Asia/Manila",
  mode:"development"|"preview"|"apply"="development") {
  const titles=await client.titles();
  const existing=tabs.filter(t=>titles.includes(t));
  const missing=tabs.filter(t=>!existing.includes(t));
  check(!missing.some(t=>titles.some(title=>title.toLowerCase()===t.toLowerCase())),"MIGRATION_REQUIRED");
  const grids=await client.read(existing,true);
  const blank=new Set<Tab>(missing);
  const seed=new Set<Tab>(missing);
  // Preflight every existing worksheet before making any changes.
  existing.forEach((key,i)=>{
    const grid=grids[i];
    if (!grid.some(occupied)) blank.add(key);
    else {
      check(JSON.stringify(grid[0])===JSON.stringify(headers(key)),"MIGRATION_REQUIRED");
      if (grid.slice(1).some(occupied)) {decodeTable(client.book,key,grid);return;}
    }
    seed.add(key);
  });

  const now=new Date().toISOString();
  const meta=(tab:Tab,...parts:string[])=>({id:logicalId(client.book,tab,...parts),createdAt:now,updatedAt:now,
    revision:1,lastMutationId:randomUUID()});
  const changes:Parameters<Sheets["update"]>[0]=[...blank].map(tab=>({range:tab+"!A1",values:[headers(tab)]}));
  if (seed.has("Profile")) changes.push({range:"Profile!A2",values:[encodeRow("Profile",{
    ...meta("Profile"),nickname,displayName,program,timezone,
  })]});
  if (seed.has("Settings")) changes.push({range:"Settings!A2",values:[encodeRow("Settings",{
    ...meta("Settings"),activeSemesterId:null,focusMin:25,shortMin:5,longMin:15,cycleLength:4,pushEnabled:false,
    dailyEnabled:false,deadlineEnabled:false,quietStart:"22:00",quietEnd:"07:00",sunday:false,
    greeting:'time',showMascot:true,decorativeMotion:true,welcomeDone:false,
  })]});
  if (seed.has("SchemaMeta")) changes.push({range:"SchemaMeta!A2",values:[encodeRow("SchemaMeta",{
    ...meta("SchemaMeta","personalization-v5"),version:5,headerDigest:digest,migrationKey:"personalization-v5",appliedAt:now,
  })]});
  const plan={newTabs:missing.length,headers:blank.size,defaults:changes.length-blank.size};
  // Production bootstraps a fresh workbook or validates a complete one.
  // Do not silently recreate a lost table in a populated database.
  if(mode!=="development" && changes.length) {
    check(!grids.some(grid=>grid.slice(1).some(occupied)),"RESTORE_OR_MIGRATE_FIRST");
  }
  if(mode==="preview") return plan;
  if(missing.length) await client.create(missing);
  if(changes.length) await client.update(changes);
  await load(client,tabs);
  return plan;
}
