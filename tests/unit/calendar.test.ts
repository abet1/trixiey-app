import {expect,it} from "vitest";
import {civilDay,offset} from "@/domain/days";
import {dayPlan,deadlineStatus,eventStatus,iso,milestones,taskMatches,taskOrder} from "@/domain/planner";
import type {Entity} from "@/domain/repository";
import {fictionalWorkspace} from "../fixtures/prototype";

const now=new Date("2028-02-28T16:00:00Z");
const today=civilDay(now,"Asia/Manila");
const base={id:"a",createdAt:now.toISOString(),updatedAt:now.toISOString(),revision:1,title:"Example",subjectId:null,notes:""};
const exam:Entity<"events">={...base,startDate:"2028-02-29",endDate:"2028-02-29",allDay:true,kind:"exam",
  startTime:null,endTime:null,color:"sage"};
const task:Entity<"tasks">={...base,dueDate:"2028-02-29",dueTime:null,priority:"urgent",completedAt:null,subtasks:[]};

it("counts local days across Manila midnight, leap day and month changes",()=>{
  expect(iso(today)).toBe("2028-02-29");
  expect(eventStatus(exam,offset(today,-2),"23:59")).toBe("2 days");
  expect(eventStatus(exam,offset(today,-1),"23:59")).toBe("Tomorrow");
  expect(eventStatus(exam,today,"23:59")).toBe("Today");
  expect(eventStatus(exam,offset(today,1),"00:00")).toBe("Past");
  expect(eventStatus({...exam,kind:"break",endDate:"2028-03-03"},offset(today,1),"08:00")).toBe("In progress");
});

it("distinguishes exact start and end instants from date-only deadlines",()=>{
  const event={...exam,allDay:false,startTime:"12:00",endTime:"13:00"};
  expect(eventStatus(event,today,"11:59")).toBe("Today");
  expect(eventStatus(event,today,"12:00")).toBe("In progress");
  expect(eventStatus(event,today,"13:00")).toBe("Ended today");
  expect(deadlineStatus(task,today,"23:59")).toBe("Today");
  expect(deadlineStatus(task,offset(today,1),"00:00")).toBe("Overdue");
  expect(deadlineStatus({...task,dueTime:"09:00"},today,"09:00")).toBe("Overdue");
  expect(deadlineStatus({...task,completedAt:base.createdAt},offset(today,1),"00:00")).toBe("Completed");
});

it("orders an inclusive all-day range, a timed event, a moved class and a deadline in one projection",async()=>{
  const data=(await fictionalWorkspace(now,"Asia/Manila","Sample")).snapshot();
  const slot=data.schedules[0];
  const overnight={...exam,id:"overnight",startTime:"23:00",endTime:"00:00",endDate:"2028-03-01",allDay:false};
  const mixed={...data,schedules:[slot],events:[{...exam,endDate:"2028-03-01"},overnight],
    tasks:[{...task,dueTime:"20:00"},{...task,id:"b",dueDate:null}],
    exceptions:[{...base,action:"move" as const,originalDate:iso(offset(today,-7)),newDate:iso(today),
      scheduleId:slot.id,startTime:"08:00",endTime:"08:45",room:null}]};
  const entries=dayPlan(mixed,today).entries;
  expect(entries.map(e=>e.type)).toEqual(["event","class","class","task","event"]);
  expect(new Set(entries.map(e=>e.key)).size).toBe(5);
  expect(dayPlan(mixed,offset(today,1)).events.map(e=>e.id)).toEqual(["a"]);
  expect(dayPlan(mixed,offset(today,2)).events).toHaveLength(0);
});

it("filters open future tasks, completed history, and priorities without mixing undated tasks into deadlines",async()=>{
  const data=(await fictionalWorkspace(now,"Asia/Manila","Sample")).snapshot();
  const undated={...task,id:"u",dueDate:null};
  const future={...task,id:"f",priority:"low" as const,dueDate:"2028-03-01"};
  const done={...task,id:"d",completedAt:base.createdAt};
  expect(taskMatches(done,"Completed",today,"10:00")).toBe(true);
  expect(taskMatches(future,"Upcoming",today,"10:00")).toBe(true);
  expect(taskMatches(undated,"Upcoming",today,"10:00")).toBe(false);
  expect([undated,future,task].sort(taskOrder("Deadline"))).toEqual([task,future,undated]);
  expect([undated,future,task].sort(taskOrder("Priority"))).toEqual([task,undated,future]);
  const summary=milestones({...data,tasks:[undated,done,future,task],events:[
    {...exam,id:"custom",kind:"countdown"},{...exam,id:"break",kind:"break"},
    {...exam,id:"end",allDay:false,startTime:"10:00",endTime:"11:00"},exam,
  ]},today,"11:00");
  expect(summary.events.map(e=>e.event.kind)).toEqual(["countdown","break","exam"]);
  expect(summary.upcoming).toEqual([future]);
});
