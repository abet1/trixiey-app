import "server-only";
import type { Collection, Entity, Snapshot } from "@/domain/repository";
import { civilDay } from "@/domain/days";
import { iso } from "@/domain/planner";
import { check, type Row, type Tab } from "./schema";
import { load, type Tables, type Located } from "./workbook";
import type { Sheets } from "../google/sheets";

export const plannerKeys = ["SchemaMeta","Profile","Settings","Semesters","Subjects","Schedules","ScheduleExceptions","Events","Tasks","Subtasks","Messages","FocusSessions"] as const;
export type Planner = Pick<Tables,typeof plannerKeys[number]>;
export const names = {tasks:"Tasks",subjects:"Subjects",semesters:"Semesters",schedules:"Schedules",
  sessions:"FocusSessions",events:"Events",settings:"Settings",messages:"Messages"} as const satisfies Record<Collection,Tab>;

export function rows<K extends Tab>(map:Map<string,Located<K>>):Row<K>[] {
  return [...map.values()].map(entry=>entry.row);
}
function publicFields<T extends {lastMutationId:string}>(row:T) {
  const {lastMutationId,...dto}=row;
  void lastMutationId;
  return dto;
}

export function validateRelations(db:Planner) {
  check(db.Profile.size===1 && db.Settings.size===1,"INITIALIZE_DATABASE");
  const term=rows(db.Settings)[0].activeSemesterId;
  if (term) check(db.Semesters.has(term));
  for (const s of rows(db.Subjects)) check(db.Semesters.has(s.semesterId));
  for (const s of rows(db.Schedules)) {
    const subject=db.Subjects.get(s.subjectId);
    check(subject);
    const term=db.Semesters.get(subject.row.semesterId)!.row;
    if (!s.archivedAt) check((s.validFrom??term.startDate)>=term.startDate && (s.validTo??term.endDate)<=term.endDate);
  }
  for (const ex of rows(db.ScheduleExceptions)) {
    const slot=db.Schedules.get(ex.scheduleId)?.row;
    check(slot);
    const term=db.Semesters.get(db.Subjects.get(slot.subjectId)!.row.semesterId)!.row;
    check((new Date(ex.originalDate).getUTCDay()||7)===slot.weekday &&
      ex.originalDate>=(slot.validFrom??term.startDate) && ex.originalDate<=(slot.validTo??term.endDate) &&
      (!ex.newDate || (ex.newDate>=term.startDate && ex.newDate<=term.endDate)));
  }
  for (const row of [...rows(db.Tasks),...rows(db.Events),...rows(db.FocusSessions)]) {
    if (row.subjectId) check(db.Subjects.has(row.subjectId));
  }
  for (const e of rows(db.Events)) if (e.semesterId) {
    check(db.Semesters.has(e.semesterId) && (!e.subjectId || db.Subjects.get(e.subjectId)?.row.semesterId===e.semesterId));
  }
  for (const step of rows(db.Subtasks)) check(db.Tasks.has(step.taskId));
}
export async function planner(client:Sheets) {
  await client.titles();
  const db=await load(client,plannerKeys);
  validateRelations(db);
  return db;
}

export function project(db:Planner, now=new Date()):Snapshot {
  const profile=rows(db.Profile)[0], settings=rows(db.Settings)[0];
  const today=iso(civilDay(now,profile.timezone));
  const active=(r:{archivedAt:string|null})=>!r.archivedAt;
  const semesters=rows(db.Semesters).filter(active).map(publicFields);
  const subjects=rows(db.Subjects).filter(active).filter(s=>semesters.some(t=>t.id===s.semesterId))
    .map(s=>({...publicFields(s),room:s.room??"",code:s.code??"",professor:s.professor??""}));
  const schedules=rows(db.Schedules).filter(active).filter(s=>subjects.some(t=>t.id===s.subjectId))
    .map(s=>({...publicFields(s),room:s.room??""}));
  const steps=rows(db.Subtasks).filter(active).sort((a,b)=>a.position-b.position);
  const tasks=rows(db.Tasks).filter(active).map(t=>({...publicFields(t),notes:t.notes??"",
    subtasks:steps.filter(s=>s.taskId===t.id).map(({id,title,completedAt})=>({id,title,completedAt}))}));
  const messages=rows(db.Messages).filter(m=>active(m)&&m.enabled&&(!m.showOn||m.showOn<=today))
    .filter(m=>m.kind!=="dated"||m.showOn===today)
    .map((m):Entity<"messages">=>({...publicFields(m),kind:m.kind==="dated"?"daily":m.kind,title:m.title??""}));
  return {semesters,subjects,schedules,tasks,
    messages:messages.some(m=>m.kind==="daily"&&m.showOn)?messages.filter(m=>m.kind!=="daily"||m.showOn):messages,
    events:rows(db.Events).filter(active).map(e=>({...publicFields(e),notes:e.notes??""})),
    sessions:rows(db.FocusSessions).filter(s=>s.outcome==="completed").map(s=>({
      id:s.id,createdAt:s.createdAt,updatedAt:s.updatedAt,revision:s.revision,phase:s.phase,
      endedAt:s.endedAt,subjectId:s.subjectId,activeMs:s.activeMs,
    })),
    settings:[{
      id:settings.id,revision:settings.revision,createdAt:settings.createdAt,updatedAt:settings.updatedAt,
      activeSemesterId:settings.activeSemesterId,nickname:profile.nickname,sunday:settings.sunday,
      focus:settings.focusMin,short:settings.shortMin,long:settings.longMin,cycleLength:settings.cycleLength,
      dailyEnabled:settings.dailyEnabled,deadlineEnabled:settings.deadlineEnabled,
      quietStart:settings.quietStart??"22:00",quietEnd:settings.quietEnd??"07:00",
    }],
  };
}
