import "server-only";
import type { Collection, Snapshot } from "@/domain/repository";
import {releasedMessages} from "./messages";
import { civilDay } from "@/domain/days";
import { iso } from "@/domain/planner";
import { check, type Row, type Tab } from "./schema";
import { load, type Tables, type Located } from "./workbook";
import type { Sheets } from "../google/sheets";

export const plannerKeys = ["SchemaMeta","Profile","Settings","Semesters","Subjects","Schedules","ScheduleExceptions","Events","Tasks","Subtasks","Messages","FocusSessions"] as const;
export type Planner = Pick<Tables,typeof plannerKeys[number]>;
export const names = {tasks:"Tasks",subjects:"Subjects",semesters:"Semesters",schedules:"Schedules",
  exceptions:"ScheduleExceptions",sessions:"FocusSessions",events:"Events",settings:"Settings",messages:"Messages"} as const satisfies Record<Collection,Tab>;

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
  if (term) check(db.Semesters.get(term)?.row.archivedAt===null);
  for (const s of rows(db.Subjects)) check(db.Semesters.has(s.semesterId));
  for (const s of rows(db.Schedules)) {
    const subject=db.Subjects.get(s.subjectId);
    check(subject);
    const term=db.Semesters.get(subject.row.semesterId)!.row;
    const from=s.validFrom??term.startDate,to=s.validTo??term.endDate;
    if (!s.archivedAt && !subject.row.archivedAt && !term.archivedAt) {
      const delta=(s.weekday-(new Date(from).getUTCDay()||7)+7)%7;
      check(from>=term.startDate && to<=term.endDate && Date.parse(from)+delta*86400000<=Date.parse(to));
    }
  }
  for (const ex of rows(db.ScheduleExceptions)) {
    const slot=db.Schedules.get(ex.scheduleId)?.row;
    check(slot);
    if (ex.action==="restore" || slot.archivedAt || db.Subjects.get(slot.subjectId)?.row.archivedAt) continue;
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
  for (const session of rows(db.FocusSessions)) if (session.taskId) check(db.Tasks.has(session.taskId));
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
    .map(s=>({...publicFields(s),room:s.room??"",code:s.code??"",professor:s.professor??"",notes:s.notes??""}));
  const pastSubjects=rows(db.Subjects).filter(s=>!subjects.some(c=>c.id===s.id))
    .map(({id,name,color})=>({id,name,color}));
  const schedules=rows(db.Schedules).filter(active).filter(s=>subjects.some(t=>t.id===s.subjectId))
    .map(s=>({...publicFields(s),room:s.room??"",classType:s.classType??"Lecture",notes:s.notes??""}));
  const exceptions=rows(db.ScheduleExceptions).filter(e=>schedules.some(s=>s.id===e.scheduleId)).map(publicFields);
  const steps=rows(db.Subtasks).filter(active).sort((a,b)=>a.position-b.position);
  const tasks=rows(db.Tasks).filter(active).map(t=>({...publicFields(t),notes:t.notes??"",
    subtasks:steps.filter(s=>s.taskId===t.id).map(({id,title,completedAt})=>({id,title,completedAt}))}));
  return {semesters,subjects,pastSubjects,schedules,exceptions,tasks,
    messages:releasedMessages(rows(db.Messages),today),
    events:rows(db.Events).filter(active).map(e=>({...publicFields(e),notes:e.notes??"",
      allDay:e.startTime===null,color:e.color??(e.kind==="exam"?"lavender":"butter")})),
    sessions:rows(db.FocusSessions).map(s=>({
      taskId:s.taskId,segments:s.segments,plannedSeconds:s.plannedSeconds,outcome:s.outcome,cycleIndex:s.cycleIndex,
      id:s.id,createdAt:s.createdAt,updatedAt:s.updatedAt,revision:s.revision,phase:s.phase,
      endedAt:s.endedAt,subjectId:s.subjectId,activeMs:s.activeMs,
    })),
    settings:[{
      id:settings.id,revision:settings.revision,createdAt:settings.createdAt,updatedAt:settings.updatedAt,
      displayName:profile.displayName,program:profile.program??"",greeting:settings.greeting??"time",
      showMascot:settings.showMascot??true,decorativeMotion:settings.decorativeMotion??true,welcomeDone:settings.welcomeDone??false,
      activeSemesterId:settings.activeSemesterId,sunday:settings.sunday,
      // Existing workbooks may still have the original capitalized default.
      nickname:profile.nickname==="Gom"?"gom":profile.nickname,
      focus:settings.focusMin,short:settings.shortMin,long:settings.longMin,cycleLength:settings.cycleLength,
      dailyEnabled:settings.dailyEnabled,deadlineEnabled:settings.deadlineEnabled,
      quietStart:settings.quietStart??"22:00",quietEnd:settings.quietEnd??"07:00",
    }],
  };
}
