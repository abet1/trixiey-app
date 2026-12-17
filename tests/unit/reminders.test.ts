import {expect,it} from "vitest";
import {defaults,isQuiet,reminders} from "@/domain/reminders";
import {fictionalWorkspace} from "../fixtures/prototype";

const zone="Asia/Manila";
const date="2027-01-01";
const at=(t:string)=>new Date(date+"T"+t+":00+08:00");
async function sample(){
  const data=(await fictionalWorkspace(at("08:00"),zone,"Sample")).snapshot();
  const task={...data.tasks[0],completedAt:null,dueDate:date,dueTime:"09:00"};
  const exam={...data.events[0],startDate:date,startTime:"09:00"};
  return {...data,tasks:[task],events:[exam]};
}

it("respects local quiet hours including both boundaries and overnight wrap",async()=>{
  expect(["21:59","22:00","00:00","06:59","07:00"].map(t=>isQuiet(t,defaults))).toEqual([false,true,true,true,false]);
  const data=await sample();
  expect(reminders(data,defaults,at("06:59"),zone,"daily")).toEqual([]);
  expect(reminders(data,defaults,at("07:00"),zone,"daily")[0].key).toBe(date);
  expect(reminders(data,{...defaults,from:"08:00",until:"08:45"},at("08:10"),zone,"script")).toEqual([]);
  expect(reminders(data,{...defaults,from:"08:05",until:"10:00"},at("08:00"),zone,"script")[0].ttl).toBe(300);
});

it("uses local dates for date-only deadlines, defaults to private text and excludes completed tasks",async()=>{
  const data=await sample();
  const task={...data.tasks[0],dueTime:null};
  const p={...defaults,daily:false,exams:false,quiet:false};
  const now=new Date("2026-12-31T16:01:00Z");
  expect(reminders({...data,tasks:[task]},p,now,zone,"daily")[0]).toMatchObject({key:date,body:"Your Bloom update is ready."});
  expect(reminders({...data,tasks:[task]},p,now,"UTC","daily")).toEqual([]);
  expect(reminders({...data,tasks:[{...task,completedAt:now.toISOString()}]},p,now,zone,"daily")).toEqual([]);
  expect(reminders({...data,tasks:[task]},p,at("08:00"),zone,"script")).toEqual([]);
  const details=reminders(data,{...defaults,detailed:true},at("08:00"),zone,"daily")[0].body;
  expect(details).toContain("1 exam");
  expect(details).toContain("1 assignment");
});

it("bounds catch-up, excludes expired exams and produces stable reminder identities",async()=>{
  const data=await sample();
  const select=(t:string)=>reminders(data,defaults,at(t),zone,"script");
  expect(select("07:59")).toEqual([]);
  expect(select("08:00").map(x=>x.kind).sort()).toEqual(["deadline","exam"]);
  expect(select("08:29").map(x=>x.key)).toEqual(select("08:00").map(x=>x.key));
  expect(select("08:30")).toEqual([]);
  expect(select("09:01")).toEqual([]);
  expect(select("08:00").every(x=>x.body==="You have a reminder in Bloom.")).toBe(true);
  const tomorrow={...data.tasks[0],dueDate:"2027-01-02",dueTime:"00:20"};
  expect(reminders({...data,tasks:[tomorrow]},{...defaults,quiet:false},at("23:30"),zone,"script")[0].kind).toBe("deadline");
});

it("uses actual class occurrences and respects cancellations and opt-in",async()=>{
  const data=await sample();
  const slot={...data.schedules[0],weekday:5,startTime:"08:30",endTime:"09:00"};
  const term={...data.semesters[0],startDate:date,endDate:date};
  const model={...data,semesters:[term],schedules:[slot],exceptions:[]};
  const p={...defaults,classes:true,assignments:false,exams:false};
  expect(reminders(model,p,at("08:00"),zone,"script")[0].kind).toBe("class");
  expect(reminders(model,{...p,classes:false},at("08:00"),zone,"script")).toEqual([]);
  const cancel={...slot,originalDate:date,scheduleId:slot.id,action:"cancel" as const,newDate:null};
  expect(reminders({...model,exceptions:[cancel]},p,at("08:00"),zone,"script")).toEqual([]);
});
