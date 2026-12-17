import {createHash,randomBytes,randomUUID} from "node:crypto";
import {afterEach,expect,it,vi} from "vitest";
import {POST} from "@/app/api/v1/export/route";
import * as google from "@/server/google/sheets";
import {initialize} from "@/server/repositories/initialize";
import {exportPlanner} from "@/server/repositories/export";
import {planner,project} from "@/server/repositories/planner";
import {encodeRow,tabs} from "@/server/repositories/schema";
import {fake,init} from "../fixtures/sheets";

afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs();});
const now="2026-12-01T00:00:00.000Z";
const stamp=()=>({id:randomUUID(),createdAt:now,updatedAt:now,revision:1,lastMutationId:randomUUID()});
const task=()=>encodeRow("Tasks",{...stamp(),title:"=1+1",subjectId:null,dueDate:null,dueTime:null,priority:"normal",
  notes:null,completedAt:null,archivedAt:null});
const focus=()=>encodeRow("FocusSessions",{...stamp(),taskId:null,subjectId:null,plannedSeconds:60,cycleIndex:1,
  phase:"focus",startedAt:now,endedAt:"2026-12-01T00:01:00.000Z",activeMs:60000,outcome:"completed",
  segments:[[now,"2026-12-01T00:01:00.000Z"]]});

it("previews a production bootstrap without writes, applies no sample data and stops on lost tables",async()=>{
  const {client,grids}=fake();
  const run=(mode:"apply"|"preview")=>initialize(client,"Sample","Sample","Sample","Asia/Manila",mode);
  expect(await run("preview")).toEqual({newTabs:14,headers:14,defaults:3});
  expect(grids.size).toBe(0);
  await run("apply");
  for(const tab of tabs) expect(grids.get(tab)?.length).toBe(["Settings","Profile","SchemaMeta"].includes(tab)?2:1);
  expect(await run("apply")).toEqual({newTabs:0,headers:0,defaults:0});
  grids.delete("Subjects");
  await expect(run("apply")).rejects.toThrow("RESTORE_OR_MIGRATE_FIRST");
  expect(grids.has("Subjects")).toBe(false);
});

it("authenticates every export before Sheets access and denies the prior owner after rotation",async()=>{
  const {client,grids}=fake();
  await init(client);
  const origin="https://bloom.example";
  const key=randomBytes(32).toString("hex");
  const activate=(value:string)=>vi.stubEnv("BLOOM_EXPORT_KEY_HASH",createHash("sha256").update(value).digest("hex"));
  vi.stubEnv("APP_ORIGIN",origin);
  vi.stubEnv("BLOOM_ENV","production");
  vi.stubEnv("VERCEL_ENV","production");
  vi.stubEnv("BLOOM_DEVICE_SECRET","a".repeat(64));
  vi.stubEnv("BLOOM_EXPORT_KEY_HASH",undefined);
  const store=vi.spyOn(google,"sheets").mockReturnValue(client);
  const download=(token:string,from=origin,query="")=>POST(new Request(origin+"/api/v1/export"+query,{
    method:"POST",headers:{origin:from,authorization:"Bearer "+token,cookie:"bloom-push=fixture"}}));
  expect((await download(key)).status).toBe(503);
  activate(key);
  expect((await download(key,"https://other.example")).status).toBe(403);
  expect((await download(key,origin,"?secret=x")).status).toBe(403);
  expect((await download("")).status).toBe(401);
  expect((await download("a".repeat(64))).status).toBe(401);
  expect(store).not.toHaveBeenCalled();
  const read=vi.spyOn(client,"read");
  const draft={...stamp(),kind:"letter" as const,title:null,body:"Unreleased fixture",showOn:"2999-01-01",enabled:true,archivedAt:null};
  grids.get("Messages")!.push(encodeRow("Messages",draft));
  const archived=encodeRow("Semesters",{...stamp(),name:"Archived",startDate:"2026-01-01",endDate:"2026-06-01",archivedAt:now});
  grids.get("Semesters")!.push(archived);
  const session=focus();
  grids.get("FocusSessions")!.push(session,session);
  const result=await download(key);
  expect(result.status).toBe(200);
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(result.headers.get("content-disposition")).toContain("attachment");
  const text=await result.text();
  expect(text).not.toMatch(/PushSubscriptions|NotificationLog|lastMutationId|SchemaMeta|GOOGLE_PRIVATE_KEY/);
  expect(text).not.toContain(key);
  const json=JSON.parse(text);
  expect(json).toMatchObject({schemaVersion:5,timezone:"Asia/Manila"});
  expect(Object.keys(json.records)).toEqual(tabs.slice(0,11));
  expect(json.records.Messages[0].body).toBe(draft.body);
  expect(json.records.Semesters[0].archivedAt).toBe(now);
  expect(json.records.FocusSessions).toHaveLength(1);
  expect(read.mock.calls[0][0]).not.toContain("PushSubscriptions");
  expect(JSON.stringify(project(await planner(client)))).not.toContain(draft.body);
  const next=randomBytes(32).toString("hex");
  activate(next);
  expect((await download(key)).status).toBe(401);
  expect((await download(next)).status).toBe(200);
  grids.get("Tasks")![0].reverse();
  const failure=await download(next);
  expect(failure.status).toBe(503);
  expect(await failure.text()).not.toContain(draft.body);
});

it("rehearses a same-workbook rollback and refuses a copy with a changed ID",async()=>{
  const {client,grids}=fake();
  await init(client);
  grids.get("Tasks")!.push(task());
  const time=new Date(now);
  const before=await exportPlanner(client,time);
  const snapshot=structuredClone(grids);
  grids.get("Tasks")!.push(task());
  expect((await exportPlanner(client,time)).records.Tasks).toHaveLength(2);
  for(const [key,values] of snapshot) grids.set(key,values);
  expect(await exportPlanner(client,time)).toEqual(before);
  await expect(exportPlanner({...client,book:"changed"},time)).rejects.toThrow("INVALID_LOGICAL_ID");
});

it("measures the warm planner read on 1000 tasks and 500 sessions without external requests",async()=>{
  const {client,grids}=fake();
  await init(client);
  grids.get("Tasks")!.push(...Array.from({length:1000},task));
  grids.get("FocusSessions")!.push(...Array.from({length:500},focus));
  const load=async()=>JSON.stringify(project(await planner(client)));
  await load();
  const metadata=vi.spyOn(client,"titles"),reads=vi.spyOn(client,"read");
  const samples:number[]=[];
  for(let i=0;i<30;i++){
    const start=performance.now();
    const body=await load();
    samples.push(performance.now()-start);
    expect(JSON.parse(body).tasks).toHaveLength(1000);
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  expect(metadata).toHaveBeenCalledTimes(30);
  expect(reads).toHaveBeenCalledTimes(30);
  process.stdout.write("Fixture-only warm planner p95 (ms) "+Math.ceil(samples.sort((a,b)=>a-b)[28])+"\n");
},30000);
