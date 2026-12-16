import "server-only";
import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import type { Sheets } from "../google/sheets";
import { check,day,encodeRow,id,instant,intervals,schema,time,title,type Cell,type Tab } from "./schema";
import { names,rows,validateRelations,type Planner } from "./planner";
import { load } from "./workbook";

const plain=z.string().trim().max(160);
const note=z.string().trim().max(4000);
const nullableId=id.nullable();
const base={id};
const sub=z.strictObject({id,title,completed:z.boolean()});
const commands=z.discriminatedUnion("key",[
  z.strictObject({...base,key:z.literal("tasks"),fields:z.strictObject({
    title,subjectId:nullableId,dueDate:day.nullable(),dueTime:time.nullable(),priority:schema.Tasks.shape.priority,
    notes:note,completed:z.boolean(),subtasks:z.array(sub).max(100),
  })}),
  z.strictObject({...base,key:z.literal("subjects"),fields:z.strictObject({
    semesterId:id,name:title,code:plain,room:plain,professor:plain,color:schema.Subjects.shape.color,
  })}),
  z.strictObject({...base,key:z.literal("semesters"),fields:z.strictObject({name:title,startDate:day,endDate:day})}),
  z.strictObject({...base,key:z.literal("schedules"),fields:z.strictObject({
    subjectId:id,room:plain,weekday:schema.Schedules.shape.weekday,startTime:time,endTime:time,
  })}),
  z.strictObject({...base,key:z.literal("events"),fields:z.strictObject({
    title,kind:schema.Events.shape.kind,subjectId:nullableId,startDate:day,endDate:day,
    startTime:time.nullable(),endTime:time.nullable(),notes:note,
  })}),
  z.strictObject({...base,key:z.literal("settings"),fields:z.strictObject({
    nickname:title,activeSemesterId:nullableId,sunday:z.boolean(),focus:z.int(),short:z.int(),long:z.int(),cycleLength:z.int(),
    dailyEnabled:z.boolean(),deadlineEnabled:z.boolean(),quietStart:time,quietEnd:time,
  })}),
  z.strictObject({...base,key:z.literal("sessions"),fields:z.strictObject({
    phase:schema.FocusSessions.shape.phase,subjectId:nullableId,endedAt:instant,activeMs:z.int().positive(),segments:intervals,
  })}),
]);
export const mutation=z.union([commands,z.strictObject({...base,key:z.enum(["tasks","events","subjects","schedules","semesters"]),archive:z.literal(true)})]);
type Command=z.infer<typeof mutation>;
type Change={tab:keyof Planner; id:string; positions:number[]; cells:Cell[]};

export async function persist(client:Sheets,db:Planner,cmd:Command,expected:number|null,mutationId:string) {
  const tab=names[cmd.key];
  const current=db[tab].get(cmd.id)?.row;
  if (expected!==null) check(current,"NOT_FOUND",404);
  if (current && current.lastMutationId!==mutationId) {
    check(expected!==null,"CONFLICT",409);
    check(expected===current.revision,"STALE",412);
    check(!("archivedAt" in current && current.archivedAt),"NOT_FOUND",404);
  }
  if (cmd.key==="sessions") check(expected===null,"IMMUTABLE",409);
  if (cmd.key==="settings") check(current && expected!==null,"STALE",412);
  const now=current?.lastMutationId===mutationId?current.updatedAt:new Date().toISOString();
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
    if (cmd.key==="semesters") check(!rows(db.Subjects).some(s=>!s.archivedAt && s.semesterId===cmd.id) &&
      rows(db.Settings)[0].activeSemesterId!==cmd.id,"IN_USE",409);
    if (cmd.key==="subjects") check(![...rows(db.Tasks),...rows(db.Schedules),...rows(db.Events)]
      .some(s=>!s.archivedAt && s.subjectId===cmd.id) && !rows(db.FocusSessions).some(s=>s.subjectId===cmd.id),"IN_USE",409);
    stage(tab,cmd.id,{archivedAt:now});
  } else {
    const f=cmd.fields;
    if ("subjectId" in f && f.subjectId) {
      const s=db.Subjects.get(f.subjectId)?.row;
      check(s && !s.archivedAt && !db.Semesters.get(s.semesterId)?.row.archivedAt,"INVALID_SUBJECT",409);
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
        const {nickname,focus,short,long,...rest}=cmd.fields;
        const profile=rows(db.Profile)[0];
        if (profile.nickname!==nickname) {
          check(current?.lastMutationId!==mutationId,"CONFLICT",409);
          stage("Profile",profile.id,{nickname});
        }
        stage(tab,cmd.id,{...rest,focusMin:focus,shortMin:short,longMin:long});
        break;
      }
      case "sessions": {
        const {segments,activeMs}=cmd.fields;
        const index=rows(db.FocusSessions).filter(s=>s.phase==="focus").length%rows(db.Settings)[0].cycleLength+1;
        stage(tab,cmd.id,{...cmd.fields,startedAt:segments[0][0],plannedSeconds:activeMs/1000,
          cycleIndex:db.FocusSessions.get(cmd.id)?.row.cycleIndex??index,outcome:"completed"});
        break;
      }
      case "subjects": {
        const {code,room,professor}=cmd.fields;
        stage(tab,cmd.id,{...cmd.fields,code:code||null,room:room||null,professor:professor||null,archivedAt:null});
        break;
      }
      case "schedules":
        stage(tab,cmd.id,{validFrom:null,validTo:null,...db.Schedules.get(cmd.id)?.row,...cmd.fields,room:cmd.fields.room||null,archivedAt:null});
        break;
      case "events":
        stage(tab,cmd.id,{semesterId:null,...cmd.fields,notes:cmd.fields.notes||null,archivedAt:null});
        break;
      case "semesters": stage(tab,cmd.id,{...cmd.fields,archivedAt:null});
    }
  }
  try {validateRelations(db);} catch {check(false,"INVALID_REFERENCE",409);}
  if (!changes.length) return;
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
