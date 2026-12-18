import {expect,it,vi,afterEach} from "vitest";
import {fake,init} from "../fixtures/sheets";
import {requestJson,sheets} from "@/server/google/sheets";
import {decodeRow,encodeRow,headers,logicalId,StoreError,tabs} from "@/server/repositories/schema";
import {Worksheet} from "@/server/repositories/workbook";
import {planner,project} from "@/server/repositories/planner";
import {mutation,persist} from "@/server/repositories/mutations";
import {legacyDigest,legacyHeaders,v2Digest,v2Headers,v3Headers,v3Digest,v4Headers,v4Digest} from "@/server/repositories/schema";
import {migrate} from "@/server/repositories/migrate";
import {importMessages} from "@/server/repositories/import-messages";
import samples from "../../seeds/messages.example.json";
import {flowersFor} from "@/domain/study";
import {dayPlan} from "@/domain/planner";

it("displays the original nickname in lowercase without rewriting custom profiles",async()=>{
  const {client}=fake();
  await init(client);
  const db=await planner(client);
  const profile=[...db.Profile.values()][0].row;
  profile.nickname="Gom";
  expect(project(db).settings[0].nickname).toBe("gom");
  expect(profile.nickname).toBe("Gom");
  profile.nickname="Sunny";
  expect(project(db).settings[0].nickname).toBe("Sunny");
});

it("opens without invitations and checks the origin, write proof and timer workspace",async()=>{
  const {client}=fake();
  await init(client);
  const origin="http://localhost:3000";
  const url=origin+"/api/v1/workspace";
  const secret="a".repeat(64);
  vi.stubEnv("APP_ORIGIN",origin);
  vi.stubEnv("BLOOM_DEVICE_SECRET",secret);
  vi.stubEnv("BLOOM_ENV","development");
  vi.stubEnv("VERCEL_ENV",undefined);
  vi.stubEnv("BLOOM_SPREADSHEET_ID",client.book);
  vi.doMock("@/server/google/sheets",()=>({sheets:()=>client}));
  try {
    const {GET,POST}=await import("@/app/api/v1/workspace/route");
    await importMessages(client,[{key:"future",kind:"letter",enabled:true,title:"Hidden subject",
      body:"Hidden text",showOn:"2999-01-01"}],true);
    const initial=await GET(new Request(url+"?today=2999-01-01"));
    expect(initial.status).toBe(200);
    expect(await initial.clone().text()).not.toMatch(/Hidden subject|Hidden text|2999-01-01/);
    const {csrf,timerOwner}=await initial.json();
    expect(timerOwner).toBe('development.'+logicalId(client.book,'Profile'));
    const headers={"Content-Type":"application/json","Origin":origin,"X-Bloom-CSRF":csrf,
      "If-None-Match":"*","Idempotency-Key":crypto.randomUUID()};
    const body=JSON.stringify({key:"semesters",id:crypto.randomUUID(),
      fields:{name:"Test term",startDate:"2030-01-01",endDate:"2030-02-01"}});
    const save=()=>POST(new Request(url,{method:"POST",headers,body}));
    const saved=await save();
    expect(saved.status).toBe(200);
    expect(await saved.text()).not.toMatch(/Hidden subject|Hidden text|2999-01-01/);
    expect((await (await save()).json()).data.semesters).toHaveLength(1);
    expect((await (await GET(new Request(url))).json()).data.semesters[0].name).toBe("Test term");
    const id=crypto.randomUUID(),endedAt="2030-01-01T00:01:00.000Z";
    const focus=(owner:string)=>POST(new Request(url,{method:"POST",headers:{...headers,"Idempotency-Key":id,"X-Bloom-Owner":owner},
      body:JSON.stringify({id,key:"sessions",fields:{phase:"focus",subjectId:null,taskId:null,cycleIndex:1,plannedSeconds:60,
        outcome:"completed",endedAt,segments:[[now,endedAt]],activeMs:60000}})}));
    expect((await focus("development.wrong")).status).toBe(403);
    expect((await focus(timerOwner)).status).toBe(200);
    expect((await (await focus(timerOwner)).json()).data.sessions).toHaveLength(1);
    expect((await POST(new Request(url,{method:"POST",headers:{...headers,"X-Bloom-CSRF":""},body}))).status).toBe(403);
    expect((await POST(new Request(url,{method:"POST",headers:{...headers,Origin:"https://wrong.invalid"},body}))).status).toBe(403);
    vi.stubEnv("BLOOM_SPREADSHEET_ID","another");
    expect((await save()).status).toBe(403);
    vi.stubEnv("BLOOM_DEVICE_SECRET","b".repeat(64));
    expect((await save()).status).toBe(403);
    vi.stubEnv("BLOOM_DEVICE_SECRET",undefined);
    expect((await GET(new Request(url))).status).toBe(503);
  } finally {
    vi.doUnmock("@/server/google/sheets");
    vi.unstubAllEnvs();
  }
});
const now="2030-01-01T00:00:00.000Z";
const stamp=()=>({id:crypto.randomUUID(),createdAt:now,updatedAt:now,revision:1,lastMutationId:crypto.randomUUID()});
const term=()=>({...stamp(),name:"=1+1",startDate:"2030-01-01",endDate:"2030-02-01",archivedAt:null});

it("preserves the v4 settings row, persists onboarding and updates Profile alongside Settings",async()=>{
  const {client,grids}=fake();
  await init(client);
  grids.get("Settings")![0]=v4Headers("Settings");
  const original=grids.get("Settings")![1].slice(0,v4Headers("Settings").length);
  grids.get("Settings")![1]=[...original];
  grids.get("SchemaMeta")![1]=encodeRow("SchemaMeta",{...stamp(),id:logicalId(client.book,"SchemaMeta","focus-v4"),
    version:4,headerDigest:v4Digest,migrationKey:"focus-v4",appliedAt:now});
  const backup=vi.fn(async()=>{});
  expect(await migrate(client,backup)).toBe(true);
  expect(await migrate(client,backup)).toBe(false);
  expect(backup).toHaveBeenCalledTimes(1);
  expect(grids.get("Settings")![1]).toEqual(original);
  const read=async()=>project(await planner(client)).settings[0];
  const {id,createdAt,updatedAt,revision,...prefs}=await read();
  expect(createdAt).toBe(updatedAt);
  expect(prefs).toMatchObject({welcomeDone:false,showMascot:true,decorativeMotion:true,greeting:"time"});
  const fields={...prefs,displayName:"Test Name",nickname:"Test",program:"",greeting:"hello",
    showMascot:false,decorativeMotion:false,welcomeDone:true};
  const cmd=mutation.parse({key:"settings",id,fields});
  const operation=crypto.randomUUID();
  for(let i=0;i<2;i++) await persist(client,await planner(client),cmd,revision,operation);
  expect(await read()).toMatchObject({...fields,revision:revision+1});
  const staleFlag=mutation.parse({key:"settings",id,fields:{...fields,welcomeDone:false}});
  await persist(client,await planner(client),staleFlag,revision+1,crypto.randomUUID());
  expect((await read()).welcomeDone).toBe(true);
});

it("validates the entire private import, previews without writes, and updates stable message IDs",async()=>{
  const {client,grids}=fake();
  await init(client);
  const permanent=samples.find(m=>m.kind==="dedication")!;
  expect(await importMessages(client,samples)).toBe(samples.length);
  await expect(importMessages(client,[...samples,{...permanent,key:"other"}],true)).rejects.toThrow("DUPLICATE");
  await expect(importMessages(client,[...samples,{...permanent,key:"bad",kind:"letter"}],true)).rejects.toThrow();
  expect(grids.get("Messages")).toHaveLength(1);
  expect(await importMessages(client,samples,true)).toBe(samples.length);
  expect(await importMessages(client,samples,true)).toBe(0);
  const read=async(instant:string)=>project(await planner(client),new Date(instant)).messages;
  const prior=await read("2029-12-31T15:59:59Z");
  expect(prior.map(m=>m.kind)).toEqual(["daily","dedication"]);
  expect(await importMessages(client,[{...permanent,body:"=plain text"}],true)).toBe(1);
  const after=await read("2029-12-31T16:00:00Z");
  expect(after.map(m=>m.kind)).toEqual(["daily","dedication","letter"]);
  expect(after[1]).toMatchObject({id:prior[1].id,body:"=plain text",revision:2});
  expect(grids.get("Messages")).toHaveLength(samples.length+1);
});

it("migrates v2 event colors without rewriting old rows or duplicating metadata",async()=>{
  const {client,grids}=fake();
  await init(client);
  for (const tab of tabs) grids.get(tab)![0]=v2Headers(tab);
  grids.get("Settings")![1].length=v4Headers("Settings").length;
  const old=encodeRow("Events",{...stamp(),title:"Existing",kind:"exam",subjectId:null,semesterId:null,
    startDate:"2030-04-01",endDate:"2030-04-02",startTime:null,endTime:null,notes:null,archivedAt:null,color:null}).slice(0,-1);
  grids.get("Events")!.push(old);
  grids.get("SchemaMeta")![1]=encodeRow("SchemaMeta",{...stamp(),id:logicalId(client.book,"SchemaMeta","academics-v2"),
    version:2,headerDigest:v2Digest,migrationKey:"academics-v2",appliedAt:now});
  const backup=vi.fn(async()=>{});
  expect(await migrate(client,backup)).toBe(true);
  expect(await migrate(client,backup)).toBe(false);
  expect(backup).toHaveBeenCalledTimes(1);
  expect(grids.get("Events")![1]).toEqual(old);
  expect(project(await planner(client)).events[0]).toMatchObject({color:"lavender",allDay:true});
});

it("validates event relationships, all-day flags, intervals, colors and date edits",async()=>{
  const {commit,subject}=await academicFixture();
  const fields={title:"Milestone",kind:"countdown",subjectId:subject.id,startDate:"2024-02-29",endDate:"2024-02-29",
    allDay:true,startTime:null,endTime:null,notes:"=test",color:"peach"};
  const cmd={key:"events",id:crypto.randomUUID(),fields};
  for (const bad of [{startDate:"2024-02-30"},{color:"unknown"},{kind:"task"}])
    expect(mutation.safeParse({...cmd,fields:{...fields,...bad}}).success).toBe(false);
  for (const bad of [{endDate:"2024-02-28"},{allDay:false},{startTime:"10:00"},
    {allDay:false,startTime:"14:00",endTime:"14:00"}])
    await expect(commit({...cmd,fields:{...fields,...bad}})).rejects.toThrow("INVALID_INPUT");
  await expect(commit({...cmd,fields:{...fields,subjectId:crypto.randomUUID()}})).rejects.toThrow("INVALID_SUBJECT");
  expect((await commit(cmd)).events[0]).toMatchObject(fields);
  const edit={...fields,kind:"exam",allDay:false,startTime:"08:30",endTime:"09:30"};
  expect((await commit({...cmd,fields:edit},1)).events[0]).toMatchObject(edit);
  expect((await commit({key:"events",id:cmd.id,archive:true},2)).events).toHaveLength(0);
});

it("keeps one task through scheduling, retrying a partial edit, completing, reopening and removal",async()=>{
  const {client,grids,commit}=await academicFixture();
  const fields={title:"Assignment",priority:"urgent",dueDate:null,dueTime:null,subjectId:null,notes:"",completed:false,subtasks:[]};
  const cmd={key:"tasks",id:crypto.randomUUID(),fields};
  expect(mutation.safeParse({...cmd,fields:{...fields,priority:"critical"}}).success).toBe(false);
  await expect(commit({...cmd,fields:{...fields,dueTime:"08:00"}})).rejects.toThrow("INVALID_INPUT");
  const day=Date.parse("2024-03-03");
  expect(dayPlan(await commit(cmd),day).tasks).toHaveLength(0);
  const scheduled={...fields,dueDate:"2024-03-03",subtasks:[{id:crypto.randomUUID(),title:"Read",completed:true}]};
  const edit=mutation.parse({...cmd,fields:scheduled});
  const operation=crypto.randomUUID();
  const update=client.update;
  client.update=async()=>{throw new StoreError(503,"TEMPORARY");};
  await expect(persist(client,await planner(client),edit,1,operation)).rejects.toThrow("TEMPORARY");
  client.update=update;
  await persist(client,await planner(client),edit,1,operation);
  const done=await commit({...cmd,fields:{...scheduled,completed:true}},2);
  expect(dayPlan(done,day).tasks[0].completedAt).toBeTruthy();
  const reopened=await commit({...cmd,fields:scheduled},3);
  expect(reopened.tasks[0].completedAt).toBeNull();
  expect(reopened.tasks[0].subtasks[0].completedAt).toBeTruthy();
  expect((await commit({key:"tasks",id:cmd.id,archive:true},4)).tasks).toHaveLength(0);
  expect(grids.get("Tasks")).toHaveLength(2);
  expect(grids.get("Subtasks")).toHaveLength(2);
  expect(grids.get("Events")).toHaveLength(1);
});

it("migrates only exact v1 sheets, preserving rows and validating a no-op rerun",async()=>{
  const {client,grids}=fake();
  await init(client);
  const record=term();
  grids.get("Semesters")!.push(encodeRow("Semesters",record));
  const course={...stamp(),semesterId:record.id,name:"Sample",code:null,professor:null,room:null,
    color:"sage" as const,archivedAt:null,notes:null};
  grids.get("Subjects")!.push(encodeRow("Subjects",course).slice(0,-1));
  for (const tab of tabs) grids.get(tab)![0]=legacyHeaders(tab);
  grids.get("Settings")![1].length=v4Headers("Settings").length;
  grids.get("SchemaMeta")![1]=encodeRow("SchemaMeta",{...stamp(),id:logicalId(client.book,"SchemaMeta","initial-v1"),
    version:1,headerDigest:legacyDigest,migrationKey:"initial-v1",appliedAt:now});
  const backup=vi.fn(async()=>{});
  grids.get("Schedules")![0].reverse();
  await expect(migrate(client,backup)).rejects.toThrow("INCOMPATIBLE_SCHEMA");
  grids.get("Schedules")![0].reverse();
  await expect(init(client)).rejects.toThrow("MIGRATION_REQUIRED");
  expect(await migrate(client,backup)).toBe(true);
  expect(await migrate(client,backup)).toBe(false);
  expect(backup).toHaveBeenCalledTimes(1);
  expect(grids.get("SchemaMeta")).toHaveLength(3);
  expect(project(await planner(client)).subjects[0]).toMatchObject({id:course.id,notes:""});
});

async function academicFixture() {
  const {client,grids}=fake();
  await init(client);
  const commit=async(input:unknown,revision:number|null=null)=>{
    await persist(client,await planner(client),mutation.parse(input),revision,crypto.randomUUID());
    return project(await planner(client));
  };
  const semesterId=crypto.randomUUID(),subjectId=crypto.randomUUID(),scheduleId=crypto.randomUUID();
  const semester={key:"semesters",id:semesterId,fields:{name:"Term",startDate:"2024-02-01",endDate:"2024-04-01"}};
  await commit(semester);
  const subject={key:"subjects",id:subjectId,fields:{name:"Sample",semesterId,code:"001",room:"",professor:"",
    notes:"=literal",color:"sage"}};
  await commit(subject);
  const slot={key:"schedules",id:scheduleId,fields:{subjectId,weekday:4,startTime:"09:00",endTime:"10:00",
    room:"A",notes:"Bring notes",classType:"Lab"}};
  await commit(slot);
  const change={key:"exceptions",id:crypto.randomUUID(),fields:{scheduleId,action:"cancel",originalDate:"2024-02-29",
    newDate:null,startTime:null,endTime:null,room:null}};
  return {client,grids,commit,semester,subject,slot,change};
}

it("rejects invalid times, parents and overlaps server-side and accepts explicit confirmation",async()=>{
  const {commit,slot,grids}=await academicFixture();
  const second={...slot,id:crypto.randomUUID()};
  await expect(commit({...second,fields:{...slot.fields,endTime:"09:00"}})).rejects.toThrow("INVALID_INPUT");
  await expect(commit({...second,fields:{...slot.fields,subjectId:crypto.randomUUID()}})).rejects.toThrow("INVALID_SUBJECT");
  await expect(commit(second)).rejects.toThrow("OVERLAP");
  expect(grids.get("Schedules")).toHaveLength(2);
  const view=await commit({...second,confirmOverlap:true});
  expect(view.schedules).toHaveLength(2);
  expect(view.schedules[0]).toMatchObject({classType:"Lab",notes:"Bring notes"});
  expect(view.subjects[0].notes).toBe("=literal");
});

it("uses one deterministic exception, rejects orphaning edits and validates replacement dates",async()=>{
  const {commit,change,semester,slot,grids}=await academicFixture();
  const day=Date.parse("2024-02-29");
  await expect(commit({...change,fields:{...change.fields,originalDate:"2024-02-28"}})).rejects.toThrow("INVALID_OCCURRENCE");
  const result=await commit(change);
  expect(dayPlan(result,day).classes).toHaveLength(0);
  const id=result.exceptions[0].id;
  expect(id).toBe(logicalId("fixture","ScheduleExceptions",slot.id,"2024-02-29"));
  await expect(commit({...slot,fields:{...slot.fields,weekday:5}},1)).rejects.toThrow("INVALID_REFERENCE");
  await expect(commit({...semester,fields:{...semester.fields,endDate:"2024-02-20"}},1)).rejects.toThrow("INVALID_REFERENCE");
  const fields={...change.fields,action:"move",newDate:"2024-04-02",startTime:"10:00",endTime:"11:00"};
  await expect(commit({...change,id,fields},1)).rejects.toThrow("INVALID_OCCURRENCE");
  const moved=await commit({...change,id,fields:{...fields,newDate:"2024-03-02"}},1);
  expect(dayPlan(moved,Date.parse("2024-03-02")).classes).toHaveLength(1);
  const restored=await commit({...change,id,fields:{...change.fields,action:"restore"}},2);
  expect(dayPlan(restored,day).classes).toHaveLength(1);
  expect(grids.get("ScheduleExceptions")).toHaveLength(2);
  expect(grids.get("Schedules")).toHaveLength(2);
});

it("archives linked subjects without losing focus history and clears the active term when archived",async()=>{
  const {client,commit,subject,semester,slot}=await academicFixture();
  const settings=project(await planner(client)).settings[0];
  const {id,activeSemesterId,nickname,sunday,focus,short,long,cycleLength,dailyEnabled,deadlineEnabled,quietStart,quietEnd}=settings;
  expect(activeSemesterId).toBeNull();
  const {displayName,program,greeting,showMascot,decorativeMotion,welcomeDone}=settings;
  const fields={displayName,program,greeting,showMascot,decorativeMotion,welcomeDone,activeSemesterId:semester.id,nickname,sunday,focus,short,long,cycleLength,dailyEnabled,deadlineEnabled,quietStart,quietEnd};
  await commit({key:"settings",id,fields},1);
  const endedAt="2030-01-01T00:01:00.000Z";
  await commit({key:"sessions",id:crypto.randomUUID(),fields:{subjectId:subject.id,phase:"focus",endedAt,taskId:null,cycleIndex:1,plannedSeconds:60,outcome:"completed",activeMs:60000,segments:[[now,endedAt]]}});
  const result=await commit({key:"subjects",id:subject.id,archive:true},1);
  expect(result.sessions[0].subjectId).toBe(subject.id);
  expect(result.pastSubjects?.[0].name).toBe("Sample");
  expect(result.schedules).toHaveLength(0);
  await expect(commit({...slot,id:crypto.randomUUID()})).rejects.toThrow("INVALID_SUBJECT");
  const archived=await commit({key:"semesters",id:semester.id,archive:true},1);
  expect(archived.settings[0].activeSemesterId).toBeNull();
  await expect(commit({key:"settings",id,fields},3)).rejects.toThrow("INVALID_SEMESTER");
});

it("initializes twice, preserves academic rows and refuses incompatible headers before creation",async()=>{
  const {client,grids}=fake();
  await init(client);
  expect(grids.size).toBe(14);
  const record=term();
  grids.get("Semesters")!.push(encodeRow("Semesters",record));
  const original=structuredClone(grids);
  await init(client);
  expect(grids).toEqual(original);
  grids.delete("Tasks");
  grids.get("Subjects")![0].reverse();
  await expect(init(client)).rejects.toThrow("MIGRATION_REQUIRED");
  expect(grids.has("Tasks")).toBe(false);
});

it("validates every header, rejects malformed records and pads trailing blanks",()=>{
  for (const key of tabs) {
    expect(headers(key).slice(0,5)).toEqual(["id","createdAt","updatedAt","revision","lastMutationId"]);
    expect(()=>decodeRow(key,["broken"])).toThrow();
  }
  expect(()=>decodeRow("Semesters",encodeRow("Semesters",term()).map(v=>v==="2030-02-01"?"2030-02-30":v))).toThrow();
  expect(decodeRow("Semesters",encodeRow("Semesters",term()).slice(0,-1)).archivedAt).toBeNull();
  expect(logicalId("a","Settings")).not.toBe(logicalId("b","Settings"));
});

it("reconciles committed timeouts, identical duplicates and stale revisions",async()=>{
  const {client,grids}=fake();
  await init(client);
  const append=client.append;
  client.append=vi.fn(async(key,values)=>{await append(key,values);throw new StoreError(503,"TEMPORARY");});
  const repo=new Worksheet(client,"Semesters");
  const row=term();
  expect(await repo.put(row,null)).toEqual(row);
  await repo.put(row,null);
  expect(client.append).toHaveBeenCalledTimes(1);
  const grid=grids.get("Semesters")!;
  grid.push([...grid[1]]);
  expect(await repo.list()).toHaveLength(1);
  await expect(repo.put({...row,lastMutationId:crypto.randomUUID()},2)).rejects.toThrow("STALE");
  await expect(repo.put(term(),1)).rejects.toThrow("NOT_FOUND");
  grid[2][5]="different";
  await expect(repo.list()).rejects.toThrow("DIVERGENT_DUPLICATES");
});

it("persists aggregates, ignores client audit fields, and blocks orphan references",async()=>{
  const {client}=fake();
  await init(client);
  const fields={title:"=1+1",priority:"normal",dueDate:"2030-01-01",dueTime:"09:00",completed:false,
    subjectId:null,notes:"001",subtasks:[{id:crypto.randomUUID(),title:"Step",completed:true}]};
  const cmd=mutation.parse({key:"tasks",id:crypto.randomUUID(),fields});
  const key=crypto.randomUUID();
  await persist(client,await planner(client),cmd,null,key);
  await persist(client,await planner(client),cmd,null,key);
  const dto=project(await planner(client));
  expect(dto.tasks).toHaveLength(1);
  expect(dto.tasks[0].notes).toBe("001");
  expect(dto.tasks[0].subtasks[0].completedAt).toBeTruthy();
  expect(JSON.stringify(dto)).not.toContain("lastMutationId");
  expect(mutation.safeParse({...cmd,fields:{...fields,revision:123}}).success).toBe(false);
  const edit=mutation.parse({...cmd,fields:{...fields,completed:true,subtasks:[]}});
  await persist(client,await planner(client),edit,1,crypto.randomUUID());
  expect(project(await planner(client)).tasks[0].subtasks).toHaveLength(0);
  const bad=mutation.parse({...cmd,fields:{...fields,subjectId:crypto.randomUUID()}});
  await expect(persist(client,await planner(client),bad,2,crypto.randomUUID())).rejects.toThrow("INVALID_SUBJECT");
});

afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
it("bounds retries on quota errors and does not replay writes",async()=>{
  vi.useFakeTimers();
  const send=vi.fn(async()=>new Response(null,{status:429}));
  vi.stubGlobal("fetch",send);
  const result=expect(requestJson("https://example.invalid",async()=>"fixture")).rejects.toMatchObject({status:429});
  await vi.runAllTimersAsync();
  await result;
  expect(send).toHaveBeenCalledTimes(3);
  await expect(requestJson("https://example.invalid",async()=>"fixture",{})).rejects.toThrow("QUOTA");
  expect(send).toHaveBeenCalledTimes(4);
});

it("uses RAW for both append and update",async()=>{
  const send=vi.fn<(url:string,opts:RequestInit)=>Promise<Response>>(async()=>Response.json({}));
  vi.stubGlobal("fetch",send);
  const {JWT}=await import("google-auth-library");
  const auth=vi.spyOn(JWT.prototype,"getAccessToken").mockImplementation(async()=>({token:"fixture"}));
  try {
    const client=sheets({...process.env,VERCEL_ENV:undefined,BLOOM_ENV:"development",BLOOM_SPREADSHEET_ID:"x".repeat(30),
      GOOGLE_SERVICE_ACCOUNT_EMAIL:"test@fixture.iam.gserviceaccount.com",GOOGLE_PRIVATE_KEY:"x".repeat(200)});
    await client.append("Tasks",[["=1+1"]]);
    await client.update([{range:"Tasks!A2",values:[["001"]]}]);
    expect(send.mock.calls[0][0]).toContain("valueInputOption=RAW");
    expect(JSON.parse(String(send.mock.calls[1][1].body)).valueInputOption).toBe("RAW");
  } finally {auth.mockRestore();}
});

it("migrates the v3 session grid without changing history and preserves a blank task link",async()=>{
  const {client,grids}=fake();
  await init(client);
  const end="2030-01-01T00:01:00.000Z";
  const old=encodeRow("FocusSessions",{...stamp(),taskId:null,phase:"focus",subjectId:null,plannedSeconds:60,
    startedAt:now,endedAt:end,segments:[[now,end]],activeMs:60000,cycleIndex:1,outcome:"completed"}).slice(0,-1);
  grids.get("FocusSessions")!.push(old);
  for(const tab of tabs) grids.get(tab)![0]=v3Headers(tab);
  grids.get("Settings")![1].length=v4Headers("Settings").length;
  grids.get("SchemaMeta")![1]=encodeRow("SchemaMeta",{...stamp(),id:logicalId(client.book,"SchemaMeta","calendar-v3"),
    version:3,headerDigest:v3Digest,migrationKey:"calendar-v3",appliedAt:now});
  const snapshot=vi.fn(async()=>{});
  expect(await migrate(client,snapshot)).toBe(true);
  expect(await migrate(client,snapshot)).toBe(false);
  expect(snapshot).toHaveBeenCalledTimes(1);
  expect(grids.get("FocusSessions")![1]).toEqual(old);
  expect(project(await planner(client)).sessions[0].taskId).toBeNull();
});

it("recovers a committed focus append, checks task links and rejects forged time totals",async()=>{
  const {client,grids,commit,subject}=await academicFixture();
  const taskId=crypto.randomUUID(),id=crypto.randomUUID();
  const endedAt="2030-01-01T00:01:00.000Z";
  const fields={phase:"focus",taskId,subjectId:subject.id,plannedSeconds:60,activeMs:60000,cycleIndex:1,
    segments:[[now,endedAt]],endedAt,outcome:"completed"};
  const cmd=mutation.parse({key:"sessions",id,fields});
  await expect(commit(cmd)).rejects.toThrow("INVALID_REFERENCE");
  await commit({key:"tasks",id:taskId,fields:{subjectId:subject.id,title:"Example",dueDate:null,dueTime:null,
    priority:"normal",notes:"",subtasks:[],completed:false}});
  await expect(commit({...cmd,fields:{...fields,activeMs:59000}})).rejects.toThrow("INVALID_INPUT");
  await expect(commit({...cmd,fields:{...fields,plannedSeconds:120}})).rejects.toThrow("INVALID_INPUT");
  const append=client.append;
  client.append=vi.fn(async(key,values)=>{await append(key,values);throw new StoreError(503,"TEMPORARY");});
  await persist(client,await planner(client),cmd,null,id);
  await persist(client,await planner(client),cmd,null,id);
  expect(client.append).toHaveBeenCalledTimes(1);
  const grid=grids.get("FocusSessions")!;
  expect(grid).toHaveLength(2);
  const retry=[...grid[1]];
  retry[1]=retry[2]="2031-01-01T00:00:00.000Z";
  grid.push(retry);
  const additional=[...retry];
  additional[4]=crypto.randomUUID();
  grid.push(additional);
  const snapshot=project(await planner(client));
  expect(snapshot.sessions).toHaveLength(1);
  expect(flowersFor(snapshot.sessions)).toHaveLength(1);
  expect(snapshot.sessions[0].activeMs).toBe(60000);
  expect(project(await planner(client)).sessions[0]).toMatchObject(fields);
  await expect(persist(client,await planner(client),mutation.parse({...cmd,fields:{...fields,taskId:null}}),null,id)).rejects.toThrow("CONFLICT");
  additional[additional.length-1]="";
  await expect(planner(client)).rejects.toThrow("DIVERGENT_DUPLICATES");
});
