import {expect,it} from "vitest";
import {civilDay,offset} from "@/domain/days";
import {dayPlan} from "@/domain/planner";
import {conflict,occurrences,weekday,nextMeeting} from "@/domain/recurrence";
import type {Entity,Snapshot} from "@/domain/repository";

const start=Date.parse("2024-02-08");
const end=Date.parse("2024-02-29");
const stamp={createdAt:"",updatedAt:"",revision:1};
const slot:Entity<"schedules">={...stamp,subjectId:"a",id:"s",weekday:4,startTime:"10:00",endTime:"11:00",
  room:"",classType:"Lab",notes:""};
const data:Snapshot={
  tasks:[],events:[],settings:[],messages:[],sessions:[],exceptions:[],
  semesters:[{...stamp,id:"t",name:"Term",startDate:"2024-02-08",endDate:"2024-03-04"}],
  subjects:[{...stamp,id:"a",name:"Lab",semesterId:"t",color:"sage",notes:"",room:"",professor:"",code:""}],
  schedules:[slot],
};
const cancel:Entity<"exceptions">={...stamp,id:"e",scheduleId:"s",action:"cancel",
  originalDate:"2024-02-08",newDate:null,startTime:null,endTime:null,room:null};
const move:Entity<"exceptions">={...cancel,id:"m",action:"move",originalDate:"2024-02-15",
  newDate:"2024-03-04",startTime:"13:00",endTime:"14:00",room:"Annex"};

it("uses Manila civil dates even around UTC midnight and maps Sundays to seven",()=>{
  expect(civilDay(new Date("2024-02-07T16:00:00Z"),"Asia/Manila")).toBe(start);
  expect(civilDay(new Date("2024-02-07T15:59:59Z"),"Asia/Manila")).toBe(offset(start,-1));
  expect(Array.from({length:7},(_,i)=>weekday(offset(start,i)))).toEqual([4,5,6,7,1,2,3]);
});

it("includes both semester boundaries and leap day, clipping optional validity",()=>{
  const term={...data.semesters[0],endDate:"2024-02-29"};
  const range={...data,semesters:[term]};
  const classes=occurrences(range,offset(start,-10),offset(end,10));
  expect(classes.map(m=>m.date)).toEqual(["2024-02-08","2024-02-15","2024-02-22","2024-02-29"]);
  expect(occurrences({...range,schedules:[{...slot,validFrom:"2024-02-09",validTo:"2024-02-23"}]},start,end)).toHaveLength(2);
});

it("cancels, moves across weeks and months, and restores by original key",()=>{
  const edited={...data,exceptions:[cancel,move]};
  expect(occurrences(edited,start,offset(end,1))).toHaveLength(2);
  expect(dayPlan(edited,offset(start,7)).classes).toHaveLength(0);
  expect(dayPlan(edited,offset(end,4)).classes).toMatchObject([{key:"s/2024-02-15",room:"Annex",startTime:"13:00"}]);
  expect(nextMeeting(edited,"s",start)?.date).toBe("2024-02-22");
  expect(occurrences({...data,exceptions:[{...cancel,action:"restore"}]},start,offset(end,1))).toHaveLength(4);
});

it("keeps multiple meetings per subject and treats touching intervals as distinct",()=>{
  const another={...slot,id:"b",startTime:"11:00",endTime:"12:00"};
  const two={...data,schedules:[slot,another]};
  expect(dayPlan(two,start).classes.map(m=>m.id)).toEqual(["s","b"]);
  expect(conflict(two,new Set(["s"]))).toBeUndefined();
  const overlapping={...two,schedules:[slot,{...another,startTime:"10:59"}],exceptions:[cancel]};
  expect(conflict(overlapping,new Set(["b"]))?.date).toBe("2024-02-15");
  expect(conflict({...overlapping,schedules:[slot,{...another,startTime:"10:59",validTo:"2024-02-08"}]},new Set(["b"]))).toBeUndefined();
});

it("checks one-off moves against another occurrence of the same series",()=>{
  const edited={...data,exceptions:[{...move,newDate:"2024-02-22",startTime:"10:10"}]};
  const meetings=dayPlan(edited,offset(start,14)).classes;
  expect(new Set(meetings.map(m=>m.key)).size).toBe(2);
  expect(conflict(edited,new Set(["s"]),move.originalDate)?.key).toBe("s/2024-02-22");
});
