import "server-only";
import {planner,rows,type Planner} from "./planner";
import type {Sheets} from "../google/sheets";

// Explicit allowlist. Never serialize an entire workbook or a client projection.
const tables=[
  "Profile","Semesters","Subjects","Schedules","ScheduleExceptions","Events",
  "Tasks","Subtasks","FocusSessions","Messages","Settings",
] as const satisfies readonly (keyof Planner)[];

export async function exportPlanner(client:Sheets,now=new Date()) {
  const db=await planner(client);
  const records=Object.fromEntries(tables.map(name=>{
    const items=[...db[name].values()];
    return [name,items.map(({row})=>{
      const {lastMutationId,...fields}=row;
      void lastMutationId;
      return fields;
    }).sort((a,b)=>a.id.localeCompare(b.id))];
  }));
  return {schemaVersion:5,generatedAt:now.toISOString(),timezone:rows(db.Profile)[0].timezone,records};
}
