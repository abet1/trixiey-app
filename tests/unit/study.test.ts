import {describe,expect,it} from "vitest";
import {achievements,activity,plotSize,qualifies,speciesAt,studyDuration} from "@/domain/study";
import type {Entity} from "@/domain/repository";

const sunday=Date.parse("2026-12-13");
const monday=Date.parse("2026-12-14");
const start="2026-12-13T15:50:00.000Z";
const end="2026-12-13T16:15:00.000Z";
const stamp={createdAt:end,updatedAt:end,revision:1};

function session(id:string,change:Partial<Entity<"sessions">>={}):Entity<"sessions"> {
  return {...stamp,id,phase:"focus",plannedSeconds:1500,activeMs:1500000,segments:[[start,end]],endedAt:end,
    outcome:"completed",cycleIndex:1,subjectId:"biology",taskId:null,...change};
}
function task(id:string,completedAt:string|null=end):Entity<"tasks"> {
  return {...stamp,id,subjectId:null,completedAt,title:"Sample",priority:"normal",notes:"",
    subtasks:[],dueDate:null,dueTime:null};
}
function report(sessions:Entity<"sessions">[],tasks:Entity<"tasks">[]=[],day=monday) {
  return activity({sessions,tasks},day);
}

describe("flower journal",()=>{
  it("requires exactly a full, completed focus with matching recorded time",()=>{
    expect(qualifies(session("a"))).toBe(true);
    const others=[
      session("b",{phase:"short"}),session("c",{phase:"long"}),
      session("d",{outcome:"abandoned",activeMs:90000,segments:[[start,"2026-12-13T15:51:30.000Z"]]}),
      session("e",{activeMs:1499999}),session("f",{plannedSeconds:0,activeMs:0}),
      session("g",{segments:[]}),session("h",{outcome:"abandoned"}),
    ];
    for(const other of others) expect(qualifies(other)).toBe(false);
    expect(report(others).flowers).toEqual([]);
  });
  it("keeps one stable identity and species across duplicate imports, ties and long inactivity",()=>{
    const records=Array.from({length:52},(_,i)=>session(String(i).padStart(3,"0")));
    const a=report(records);
    const b=report([...records].reverse().concat(records),[],Date.parse("2030-01-01"));
    expect(b.flowers).toEqual(a.flowers);
    expect(b.flowers).toHaveLength(52);
    expect(b.lifetime.activeMs).toBe(52*1500000);
    expect(b.week.sessions).toBe(0);
    expect(b.flowers[0]).toMatchObject({id:"000",ordinal:1,species:"Daisy"});
    expect(b.flowers[4].species).toBe("Tulip");
    expect(b.flowers[9].species).toBe("Sunflower");
    expect(plotSize).toBe(10);
  });
  it("applies species changes only at five and ten",()=>{
    expect([1,4,5,9,10,50].map(speciesAt)).toEqual(["Daisy","Daisy","Tulip","Tulip","Sunflower","Sunflower"]);
  });
  it.each([
    ["First Bloom","sessions",1],["Tulips","sessions",5],["Sunflowers","sessions",10],
    ["Growing Strong","activeMs",5*3600000],["Little Wins","tasks",25],
    ["Wildflower Garden","sessions",50],["In Full Bloom","activeMs",25*3600000],
  ] as const)("checks the exact %s threshold",(name,key,goal)=>{
    const unlocked=(amount:number)=>achievements({activeMs:0,tasks:0,sessions:0,bySubject:new Map(),[key]:amount})
      .find(b=>b.name===name)?.earned;
    expect(unlocked(goal-1)).toBe(false);
    expect(unlocked(goal)).toBe(true);
    expect(unlocked(goal+1)).toBe(true);
  });
});

describe("calendar reporting",()=>{
  it("shows zero values and no earned milestones with an empty source",()=>{
    const empty=report([]);
    expect(empty.days).toHaveLength(7);
    expect(empty.days.every(d=>!d.activeMs && !d.sessions && !d.tasks)).toBe(true);
    expect(empty.badges.every(b=>!b.earned)).toBe(true);
    expect(empty.lifetime.bySubject.size).toBe(0);
    expect(studyDuration(0)).toBe("0 min");
  });
  it("splits Sunday and Monday in Manila and credits one finish on Monday",()=>{
    const s=session("a");
    const previous=report([s],[task("t")],sunday);
    const current=report([s],[task("t")]);
    expect(previous.days[6].day).toBe(sunday);
    expect(current.days[0].day).toBe(monday);
    expect(previous.week).toMatchObject({activeMs:600000,sessions:0,tasks:0});
    expect(current.week).toMatchObject({activeMs:900000,sessions:1,tasks:1});
    expect(current.week.bySubject.get("biology")).toBe(900000);
    expect(activity({sessions:[s],tasks:[]},sunday,"UTC").week.activeMs).toBe(1500000);
  });
  it("credits a midnight finish without counting a second in the new day",()=>{
    const midnight="2026-12-13T16:00:00.000Z";
    const s=session("a",{segments:[[start,midnight]],activeMs:600000,plannedSeconds:600,endedAt:midnight});
    expect(report([s]).day).toMatchObject({activeMs:0,sessions:1});
    expect(report([s],[],sunday).day).toMatchObject({activeMs:600000,sessions:0});
  });
  it("groups only active seconds from partial and full study across pauses by subject",()=>{
    const s=session("a",{segments:[[start,"2026-12-13T15:55:00.000Z"],["2026-12-13T16:10:00.000Z",end]],
      activeMs:600000,plannedSeconds:600});
    const partial=session("p",{subjectId:null,outcome:"abandoned",activeMs:90500,
      segments:[["2026-12-13T16:00:00.000Z","2026-12-13T16:01:30.500Z"]]});
    const r=report([s,partial,partial,session("break",{phase:"short"})]);
    expect(r.flowers).toHaveLength(1);
    expect(r.day.bySubject.get(null)).toBe(90500);
    expect(r.day.bySubject.get("biology")).toBe(300000);
    expect(r.week.activeMs).toBe(390500);
    expect(r.lifetime.activeMs).toBe(690500);
    expect(studyDuration(r.week.activeMs)).toBe("6m 30s");
    expect([...r.week.bySubject.values()].reduce((sum,n)=>sum+n,0)).toBe(r.week.activeMs);
  });
  it("uses completed task identities and completion date, excluding reopened tasks",()=>{
    const tasks=Array.from({length:25},(_,i)=>task(String(i)));
    const r=report([],tasks.concat(tasks));
    expect(r.day.tasks).toBe(25);
    expect(r.lifetime.tasks).toBe(25);
    expect(r.badges.find(b=>b.name==="Little Wins")?.earned).toBe(true);
    expect(report([],[...tasks.slice(1),task("0",null)]).week.tasks).toBe(24);
  });
});
