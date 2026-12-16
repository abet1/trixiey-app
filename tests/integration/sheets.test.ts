import {expect,it,vi,afterEach} from "vitest";
import type {Sheets,Grid} from "@/server/google/sheets";
import {requestJson,sheets} from "@/server/google/sheets";
import {decodeRow,encodeRow,headers,logicalId,StoreError,tabs,type Tab} from "@/server/repositories/schema";
import {Worksheet} from "@/server/repositories/workbook";
import {initialize} from "@/server/repositories/initialize";
import {planner,project} from "@/server/repositories/planner";
import {mutation,persist} from "@/server/repositories/mutations";
import {identityConfig,issue} from "@/server/auth/policy";

function fake() {
  const grids=new Map<Tab,Grid>();
  const client:Sheets={
    book:"fixture",
    async titles(){return [...grids.keys()];},
    async create(keys){for(const key of keys) grids.set(key,[]);},
    async read(keys){return keys.map(key=>structuredClone(grids.get(key)!));},
    async append(key,values){grids.get(key)!.push(...values);},
    async update(changes){
      for(const change of changes) {
        const [key,n]=change.range.split("!A");
        grids.get(key as Tab)![Number(n)-1]=change.values[0];
      }
    },
  };
  return {client,grids};
}
const init=(c:Sheets)=>initialize(c,"Sample","Sample","Sample program");

it("authorizes workspace reads and conditional writes, binding CSRF to one session",async()=>{
  const {client}=fake();
  await init(client);
  const origin="http://localhost:3000";
  const url=origin+"/api/v1/workspace";
  const secret="a".repeat(64);
  vi.stubEnv("APP_ORIGIN",origin);
  vi.stubEnv("BLOOM_DEVICE_SECRET",secret);
  vi.stubEnv("BLOOM_ENV","development");
  vi.stubEnv("VERCEL_ENV",undefined);
  const policy=identityConfig(process.env)!;
  let value="";
  const claimed=new Set<string>();
  const claimInvite=async(id:string)=>{
    if (claimed.has(id)) throw new Error();
    claimed.add(id);
  };
  vi.doMock("next/headers",()=>({cookies:async()=>({get:()=>({value})})}));
  vi.doMock("@/server/google/sheets",()=>({sheets:()=>({...client,claimInvite})}));
  try {
    const {GET,POST}=await import("@/app/api/v1/workspace/route");
    const session=await import("@/app/api/auth/session/route");
    const invite=issue(policy,"invite").value;
    const redeem=(from:string)=>session.POST(new Request(origin+"/api/auth/session",{
      method:"POST",headers:{Origin:from,"X-Bloom-Invite":invite},
    }));
    expect((await redeem("https://example.invalid")).status).toBe(403);
    const accepted=await redeem(origin);
    expect(accepted.status).toBe(204);
    expect(accepted.headers.get("set-cookie")).toContain("HttpOnly");
    value=accepted.headers.get("set-cookie")!.split(";")[0].split("=")[1];
    expect((await redeem(origin)).headers.has("set-cookie")).toBe(false);
    const initial=await GET(new Request(url));
    expect(initial.status).toBe(200);
    const {csrf}=await initial.json();
    const headers={"Content-Type":"application/json","Origin":origin,"X-Bloom-CSRF":csrf,
      "If-None-Match":"*","Idempotency-Key":crypto.randomUUID()};
    const body=JSON.stringify({key:"semesters",id:crypto.randomUUID(),
      fields:{name:"Test term",startDate:"2030-01-01",endDate:"2030-02-01"}});
    const save=()=>POST(new Request(url,{method:"POST",headers,body}));
    expect((await save()).status).toBe(200);
    expect((await (await save()).json()).data.semesters).toHaveLength(1);
    expect((await (await GET(new Request(url))).json()).data.semesters[0].name).toBe("Test term");
    value=issue(policy,"device").value;
    expect((await save()).status).toBe(403);
    vi.stubEnv("BLOOM_DEVICE_SECRET",undefined);
    expect((await GET(new Request(url))).status).toBe(401);
  } finally {
    vi.doUnmock("next/headers");
    vi.doUnmock("@/server/google/sheets");
    vi.unstubAllEnvs();
  }
});
const now="2030-01-01T00:00:00.000Z";
const stamp=()=>({id:crypto.randomUUID(),createdAt:now,updatedAt:now,revision:1,lastMutationId:crypto.randomUUID()});
const term=()=>({...stamp(),name:"=1+1",startDate:"2030-01-01",endDate:"2030-02-01",archivedAt:null});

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
