import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {elapsed,initialBook,matches,retryDelay,settle,target,transition,validPlan,type Action,type TimerBook} from "@/domain/timer";
import {activity} from "@/domain/planner";
import {recoveryView} from "@/domain/recovery";
import {fictionalWorkspace} from "../fixtures/prototype";

const plan={focus:25,short:5,long:15,cycleLength:4};
const start=()=>({type:"start" as const,id:crypto.randomUUID()});
const advance=(seconds:number)=>vi.advanceTimersByTime(seconds*1000);
const step=(book:TimerBook,action:Action={type:"check"})=>transition(book,action,Date.now(),plan);
beforeEach(()=>{
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T15:50:00Z"));
});
afterEach(()=>{vi.useRealTimers();});

it("projects only a deadline, frozen seconds and queue status for offline relaunch",()=>{
  const initial=step(initialBook(),{type:"select",subjectId:"subject",taskId:"task"});
  const running=step(initial,start());
  expect(recoveryView(running)).toEqual({end:Date.now()+1500000,paused:null,pending:false});
  advance(600);
  const paused=step(running,{type:"pause"});
  advance(480);
  expect(recoveryView(paused)).toEqual({end:null,paused:900,pending:false});
  const resumed=step(paused,{type:"resume"});
  expect(recoveryView(resumed)).toEqual({end:Date.now()+900000,paused:null,pending:false});
  advance(1200);
  const done=step(resumed);
  expect(recoveryView(done)).toEqual({end:null,paused:null,pending:true});
  expect(recoveryView(settle(done,done.pending[0],true))).toEqual({end:null,paused:null,pending:false});
});

it("recovers running and paused phases and closes exactly at the target after sleep",()=>{
  const action=start();
  const running=step(initialBook(),action);
  advance(600);
  const paused=step(structuredClone(running),{type:"pause"});
  advance(480);
  expect(elapsed(paused.timer,Date.now())).toBe(600000);
  const resumed=step(structuredClone(paused),{type:"resume"});
  expect(target(resumed.timer)).toBe(Date.now()+900000);
  advance(2100);
  const done=step(structuredClone(resumed));
  expect(done.timer).toMatchObject({status:"completed",mode:"short",completed:1,run:null});
  expect(done.pending).toEqual([expect.objectContaining({id:action.id,activeMs:1500000,endedAt:"2026-12-13T16:23:00.000Z",
    segments:[["2026-12-13T15:50:00.000Z","2026-12-13T16:00:00.000Z"],
      ["2026-12-13T16:08:00.000Z","2026-12-13T16:23:00.000Z"]]})]);
  advance(86400);
  expect(step(step(done))).toBe(done);
  expect(step(structuredClone(done)).pending).toHaveLength(1);
});

it("starts only once and gives completion precedence over a late reset",()=>{
  const running=step(initialBook(),start());
  expect(step(running,start())).toBe(running);
  advance(1500);
  const reset=step(running,{type:"reset",mode:"focus"});
  expect(reset.pending[0].outcome).toBe("completed");
  expect(reset.timer.completed).toBe(1);
});

it("offers a long break every fourth focus, and never advances for a break or skip",()=>{
  let book=initialBook();
  for(let i=1;i<=4;i++) {
    book=step(book,start());
    advance(1500);
    book=step(book);
    expect(book.timer.mode).toBe(i===4?"long":"short");
    if (i===4) {
      book=step(book,start());
      advance(900);
      book=step(book);
    } else book=step(book,{type:"skip"});
    expect(book.timer.completed).toBe(i);
    expect(book.timer.mode).toBe("focus");
  }
  expect(book.pending.map(s=>s.phase)).toEqual(["focus","focus","focus","focus","long"]);
});

it("bounds new plans and freezes duration and cycle at start",()=>{
  for (const n of [0,-1,181,1.5,NaN]) expect(validPlan({...plan,long:n})).toBe(false);
  expect(validPlan({...plan,cycleLength:13})).toBe(false);
  const book=transition(initialBook(),start(),Date.now(),{...plan,cycleLength:1,focus:1});
  advance(60);
  expect(step(book).timer.mode).toBe("long");
});

it("retains partial work without a completion or break credit",()=>{
  const book=step(initialBook(),start());
  const paused=step(book,{type:"pause"});
  expect(step(paused,{type:"reset",mode:"focus"}).pending).toEqual([]);
  advance(90);
  const saved=step(book,{type:"pause"});
  advance(60);
  const reset=step(saved,{type:"reset",mode:"short"});
  expect(reset.timer.completed).toBe(0);
  expect(reset.pending[0]).toMatchObject({activeMs:90000,outcome:"abandoned"});
  expect(step(step(reset,start()),{type:"skip"}).pending).toHaveLength(1);
});

it("flags backward transitions without losing the running state",()=>{
  const book=step(initialBook(),start());
  vi.setSystemTime(Date.now()-3000);
  expect(()=>step(book)).toThrow("CLOCK");
  expect(elapsed(book.timer,Date.now())).toBe(0);
});

it("keeps the same ID after a lost acknowledgment, quarantines conflicts and settles only once",()=>{
  const running=step(initialBook(),start());
  advance(1500);
  const done=step(running);
  const item=done.pending[0];
  advance(retryDelay(0)/1000);
  const retry=step(structuredClone(done));
  expect(retryDelay(100)).toBe(300000);
  expect(matches(retry.pending[0],item)).toBe(true);
  expect(matches(item,{...item,subjectId:"different"})).toBe(false);
  const conflict=settle(retry,item,false);
  expect(conflict.conflicts).toEqual([item.id]);
  expect(conflict.pending).toEqual([item]);
  const clear=settle(retry,item,true);
  expect(settle(clear,item,true).pending).toEqual([]);
});

it("splits active study at Manila midnight, excluding breaks and counting only full focus rewards",async()=>{
  const zone="Asia/Manila";
  const data=(await fictionalWorkspace(new Date(),zone,"Sample")).snapshot();
  const running=step(initialBook(),start());
  advance(1500);
  const done=step(running);
  const record={...done.pending[0],createdAt:"",updatedAt:"",revision:1};
  const snapshot={...data,sessions:[record,{...record,phase:"long" as const,id:"rest"}]};
  expect(activity(snapshot,Date.parse("2026-12-13"),zone)).toMatchObject({count:1,todayMin:10,weekMin:10});
  expect(activity(snapshot,Date.parse("2026-12-14"),zone)).toMatchObject({count:1,todayMin:15,weekMin:15});
});
