import "server-only";
import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import type { Sheets } from "../google/sheets";
import { check,day,encodeRow,id,instant,intervals,logicalId,schema,time,title,StoreError,type Cell,type Tab } from "./schema";
import { names,project,rows,validateRelations,type Planner } from "./planner";
import {conflict,weekday,type Meeting} from "@/domain/recurrence";
import { load } from "./workbook";

const plain=z.string().trim().max(160);
const note=z.string().trim().max(4000);
const nullableId=id.nullable();
const base={id};
const academic={id,confirmOverlap:z.boolean().optional()};
const sub=z.strictObject({id,title,completed:z.boolean()});
const commands=z.discriminatedUnion("key",[
  z.strictObject({...base,key:z.literal("tasks"),fields:z.strictObject({
    title,subjectId:nullableId,dueDate:day.nullable(),dueTime:time.nullable(),priority:schema.Tasks.shape.priority,
    notes:note,completed:z.boolean(),subtasks:z.array(sub).max(100),
  })}),
  z.strictObject({...academic,key:z.literal("subjects"),fields:z.strictObject({
    semesterId:id,name:title,code:plain,room:plain,professor:plain,color:schema.Subjects.shape.color,notes:note,
  })}),
  z.strictObject({...academic,key:z.literal("semesters"),fields:z.strictObject({name:title,startDate:day,endDate:day})}),
  z.strictObject({...academic,key:z.literal("schedules"),fields:z.strictObject({
    subjectId:id,room:plain,weekday:schema.Schedules.shape.weekday,startTime:time,endTime:time,classType:title,notes:note,
  })}),
  z.strictObject({...academic,key:z.literal("exceptions"),fields:z.strictObject({
    scheduleId:id,originalDate:day,action:schema.ScheduleExceptions.shape.action,
    newDate:day.nullable(),startTime:time.nullable(),endTime:time.nullable(),room:title.nullable(),
  })}),
  z.strictObject({...base,key:z.literal("events"),fields:z.strictObject({
    title,kind:schema.Events.shape.kind,subjectId:nullableId,startDate:day,endDate:day,
    startTime:time.nullable(),endTime:time.nullable(),notes:note,allDay:z.boolean(),color:schema.Events.shape.color.unwrap(),
  })}),
  z.strictObject({...base,key:z.literal("settings"),fields:z.strictObject({
    displayName:title,program:plain,greeting:schema.Settings.shape.greeting.unwrap(),
    showMascot:z.boolean(),decorativeMotion:z.boolean(),welcomeDone:z.boolean(),
    nickname:title,activeSemesterId:nullableId,sunday:z.boolean(),focus:z.int(),short:z.int(),long:z.int(),cycleLength:z.int(),
    dailyEnabled:z.boolean(),deadlineEnabled:z.boolean(),quietStart:time,quietEnd:time,
  })}),
  z.strictObject({...base,key:z.literal("sessions"),fields:z.strictObject({
    taskId:nullableId,plannedSeconds:z.int().min(60).max(10800).multipleOf(60),cycleIndex:z.int().min(1).max(12),
    outcome:schema.FocusSessions.shape.outcome,phase:schema.FocusSessions.shape.phase,subjectId:nullableId,endedAt:instant,activeMs:z.int().positive(),segments:intervals,
  })}),
]);
export const mutation=z.union([commands,z.strictObject({...base,key:z.enum(["tasks","events","subjects","schedules","semesters"]),archive:z.literal(true)})]);
type Command=z.infer<typeof mutation>;
type Change={tab:keyof Planner; id:string; positions:number[]; cells:Cell[]};

export class OverlapError extends StoreError {
  conflict;
  constructor(meeting:Meeting) {
    super(409,"OVERLAP");
    const {subjectId,date,startTime,endTime}=meeting;
    this.conflict={subjectId,date,startTime,endTime};
  }
}

export async function persist(client:Sheets,db:Planner,cmd:Command,expected:number|null,mutationId:string) {
  const tab=names[cmd.key];
  const recordId=cmd.key==="exceptions"
    ?logicalId(client.book,"ScheduleExceptions",cmd.fields.scheduleId,cmd.fields.originalDate):cmd.id;
  if (expected!==null) check(recordId===cmd.id,"INVALID_REFERENCE",409);
  const current=db[tab].get(recordId)?.row;
  if (expected!==null) check(current,"NOT_FOUND",404);
  if (current && current.lastMutationId!==mutationId) {
    check(expected!==null,"CONFLICT",409);
    check(expected===current.revision,"STALE",412);
    check(!("archivedAt" in current && current.archivedAt),"NOT_FOUND",404);
  }
  if (cmd.key==="sessions") check(expected===null,"IMMUTABLE",409);
  if (cmd.key==="settings") check(current && expected!==null,"STALE",412);
  // An interrupted edit may have appended new steps before its batched parent update.
  const priorStep=cmd.key==="tasks" && !("archive" in cmd)
    ?rows(db.Subtasks).find(step=>step.taskId===cmd.id && step.lastMutationId===mutationId):undefined;
  const now=current?.lastMutationId===mutationId?current.updatedAt:priorStep?.updatedAt??new Date().toISOString();
  const changes:Change[]=[];
  function stage(key:keyof Planner,uuid:string,fields:Record<string,unknown>) {
    const located=db[key].get(uuid);
    const old=located?.row;
    const replay=old?.lastMutationId===mutationId;
    const result=schema[key].safeParse({...old,...fields,id:uuid,createdAt:old?.createdAt??now,updatedAt:now,
      lastMutationId:mutationId,revision:replay?old.revision:(old?.revision??0)+1});
    check(result.success,"INVALID_INPUT",422);
    if (replay) {
      check(isDeepStrictEqual(old,result.data),"CONFLICT",409);
      return;
    }
    const positions=located?.positions??[];
    changes.push({tab:key,id:uuid,positions,cells:encodeRow(key,result.data)});
    // This request owns its snapshot. Validate the final graph before any writes.
    const table:Map<string,{row:typeof result.data;positions:number[]}>=db[key];
    table.set(uuid,{row:result.data,positions});
  }
  if ("archive" in cmd) {
    check(current && expected!==null,"NOT_FOUND",404);
    const settings=rows(db.Settings)[0];
    if (cmd.key==="semesters" && settings.activeSemesterId===cmd.id)
      stage("Settings",settings.id,{activeSemesterId:null});
    stage(tab,cmd.id,{archivedAt:now});
  } else {
    const f=cmd.fields;
    if ("subjectId" in f && f.subjectId) {
      const s=db.Subjects.get(f.subjectId)?.row;
      const historical=cmd.key==="sessions" || (cmd.key==="tasks" || cmd.key==="events") && current &&
        "subjectId" in current && current.subjectId===f.subjectId;
      check(s && (historical || (!s.archivedAt && db.Semesters.get(s.semesterId)?.row.archivedAt===null)),"INVALID_SUBJECT",409);
    }
    const term="semesterId" in f?f.semesterId:"activeSemesterId" in f?f.activeSemesterId:null;
    if (term) check(db.Semesters.get(term)?.row.archivedAt===null,"INVALID_SEMESTER",409);
    switch(cmd.key) {
      case "tasks": {
        const {subtasks,completed,...task}=cmd.fields;
        const previous=db.Tasks.get(cmd.id)?.row;
        stage(tab,cmd.id,{...task,notes:task.notes||null,completedAt:completed?previous?.completedAt??now:null,archivedAt:null});
        const ids=new Set(subtasks.map(s=>s.id));
        check(ids.size===subtasks.length,"DUPLICATE_SUBTASK",409);
        for (const old of rows(db.Subtasks)) {
          if (old.taskId===cmd.id && !old.archivedAt && !ids.has(old.id)) {
            check(current?.lastMutationId!==mutationId,"CONFLICT",409);
            stage("Subtasks",old.id,{archivedAt:now});
          }
        }
        subtasks.forEach((s,position)=>{
          const old=db.Subtasks.get(s.id)?.row;
          check(!old || (old.taskId===cmd.id && !old.archivedAt),"CONFLICT",409);
          stage("Subtasks",s.id,{taskId:cmd.id,title:s.title,position,completedAt:s.completed?old?.completedAt??now:null,archivedAt:null});
        });
        break;
      }
      case "settings": {
        const {nickname,displayName,program,focus,short,long,...rest}=cmd.fields;
        const profile=rows(db.Profile)[0];
        if (profile.nickname!==nickname || profile.displayName!==displayName || profile.program!==(program||null)) {
          check(current?.lastMutationId!==mutationId,"CONFLICT",409);
          stage("Profile",profile.id,{nickname,displayName,program:program||null});
        }
        stage(tab,cmd.id,{...rest,welcomeDone:rest.welcomeDone || !!rows(db.Settings)[0].welcomeDone,focusMin:focus,shortMin:short,longMin:long});
        break;
      }
      case "sessions": {
        const {segments,taskId,subjectId,phase,endedAt,outcome}=cmd.fields;
        const task=taskId?db.Tasks.get(taskId)?.row:null;
        check(!taskId || (task && (!subjectId || !task.subjectId || task.subjectId===subjectId)),"INVALID_REFERENCE",409);
        check(phase==="focus" || (!taskId && !subjectId),"INVALID_INPUT",422);
        check(outcome!=="completed" || segments.at(-1)?.[1]===endedAt,"INVALID_INPUT",422);
        stage(tab,cmd.id,{...cmd.fields,startedAt:segments[0][0]});
        break;
      }
      case "subjects": {
        const {code,room,professor}=cmd.fields;
        stage(tab,cmd.id,{...cmd.fields,notes:cmd.fields.notes||null,code:code||null,room:room||null,professor:professor||null,archivedAt:null});
        break;
      }
      case "schedules":
        stage(tab,cmd.id,{validFrom:null,validTo:null,...db.Schedules.get(cmd.id)?.row,...cmd.fields,
          notes:cmd.fields.notes||null,room:cmd.fields.room||null,archivedAt:null});
        break;
      case "exceptions": {
        const {scheduleId,originalDate,newDate}=cmd.fields;
        const slot=db.Schedules.get(scheduleId)?.row;
        check(slot && !slot.archivedAt,"INVALID_REFERENCE",409);
        const course=db.Subjects.get(slot.subjectId)?.row;
        check(course && !course.archivedAt,"INVALID_REFERENCE",409);
        const semester=db.Semesters.get(course.semesterId)?.row;
        check(semester && !semester.archivedAt && weekday(Date.parse(originalDate))===slot.weekday &&
          originalDate>=(slot.validFrom??semester.startDate) && originalDate<=(slot.validTo??semester.endDate) &&
          (!newDate || (newDate>=semester.startDate && newDate<=semester.endDate)),"INVALID_OCCURRENCE",422);
        check(current || cmd.fields.action!=="restore","NOT_FOUND",404);
        stage(tab,recordId,cmd.fields);
        break;
      }
      case "events": {
        const {allDay,...event}=cmd.fields;
        check(allDay ? event.startTime===null && event.endTime===null : event.startTime && event.endTime,"INVALID_INPUT",422);
        stage(tab,cmd.id,{semesterId:db.Events.get(cmd.id)?.row.semesterId??null,...event,notes:event.notes||null,archivedAt:null});
        break;
      }
      case "semesters": stage(tab,cmd.id,{...cmd.fields,archivedAt:null});
    }
  }
  try {validateRelations(db);} catch {check(false,"INVALID_REFERENCE",409);}
  if (!changes.length) return;
  if (!("archive" in cmd) && !("confirmOverlap" in cmd && cmd.confirmOverlap) &&
      (cmd.key==="exceptions" || cmd.key==="schedules" || cmd.key==="subjects" || cmd.key==="semesters")) {
    const view=project(db);
    const ids=view.schedules.filter(s=>{
      if (cmd.key==="exceptions") return cmd.fields.action!=="cancel" && s.id===cmd.fields.scheduleId;
      if (cmd.key==="subjects") return s.subjectId===cmd.id && current && "semesterId" in current &&
        current.semesterId!==cmd.fields.semesterId;
      if (cmd.key==="semesters") return view.subjects.some(c=>c.id===s.subjectId && c.semesterId===cmd.id) &&
        current && "startDate" in current && (current.startDate>cmd.fields.startDate || current.endDate<cmd.fields.endDate);
      return s.id===cmd.id;
    }).map(s=>s.id);
    const clash=conflict(view,new Set(ids),cmd.key==="exceptions"?cmd.fields.originalDate:undefined);
    if (clash) throw new OverlapError(clash);
  }
  const affected=[...new Set(changes.map(c=>c.tab))];
  let failure:unknown;
  try {
    for (const key of affected) {
      const inserts=changes.filter(c=>c.tab===key&&!c.positions.length);
      if (inserts.length) await client.append(key,inserts.map(c=>c.cells));
    }
    const updates=changes.flatMap(c=>c.positions.map(n=>({range:c.tab+"!A"+n,values:[c.cells]})));
    if (updates.length) await client.update(updates);
  } catch(error) {failure=error;}
  const confirmed=await load(client,affected);
  for (const change of changes) {
    const stored=confirmed[change.tab].get(change.id)?.row;
    if (stored && isDeepStrictEqual(encodeRow(change.tab as Tab,stored),change.cells)) continue;
    if (failure) throw failure;
    check(false,"WRITE_UNCONFIRMED",503);
  }
}
