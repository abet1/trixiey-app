import {dayReader,weekOf} from "./days";
import type {Entity,Snapshot,StudySession} from "./repository";

export type Totals={
  activeMs:number;
  sessions:number;
  tasks:number;
  bySubject:Map<string|null,number>;
};
const empty=():Totals=>({activeMs:0,sessions:0,tasks:0,bySubject:new Map()});
const hour=3600000;

export function studyDuration(ms:number) {
  if (ms===0) return "0 min";
  const seconds=Math.floor(ms/1000);
  const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60;
  return [h && h+"h",m && m+"m",s && s+"s"].filter(Boolean).join(" ")||"<1s";
}

export function qualifies(session:StudySession) {
  return session.phase==="focus" && session.outcome==="completed" &&
    session.plannedSeconds>0 && session.activeMs===session.plannedSeconds*1000 &&
    session.activeMs===session.segments.reduce((sum,[a,b])=>sum+(Date.parse(b)-Date.parse(a)),0);
}

export function speciesAt(ordinal:number) {
  if (ordinal>=10) return "Sunflower";
  if (ordinal>=5) return "Tulip";
  return "Daisy";
}

export type Bloom={id:string;ordinal:number;species:ReturnType<typeof speciesAt>;endedAt:string;subjectId:string|null};
export const plotSize=10;

export function achievements({sessions,tasks,activeMs}:Totals) {
  const targets=[
    {name:"First Bloom",goal:1,value:sessions,unit:"sessions",art:"Daisy",note:"A fresh start. Your first daisy is here."},
    {name:"Tulips",goal:5,value:sessions,unit:"sessions",art:"Tulip",note:"A moment of kindness. Pink tulips start at flower five."},
    {name:"Sunflowers",goal:10,value:sessions,unit:"sessions",art:"Sunflower",note:"A little sunshine. Sunflowers start at flower ten."},
    {name:"Growing Strong",goal:5*hour,value:activeMs,unit:"time",art:"Sprout",note:"Five hours of active study, one stretch at a time."},
    {name:"Little Wins",goal:25,value:tasks,unit:"tasks",art:"Check",note:"Every checked task matters, even the little ones."},
    {name:"Wildflower Garden",goal:50,value:sessions,unit:"sessions",art:"Wildflower",note:"Fifty full focus sessions make a meadow."},
    {name:"In Full Bloom",goal:25*hour,value:activeMs,unit:"time",art:"Award",note:"Twenty-five hours of study, gathered at your pace."},
  ] as const;
  return targets.map(target=>({...target,earned:target.value>=target.goal}));
}

function addTime(group:Totals,subjectId:string|null,ms:number) {
  group.activeMs+=ms;
  group.bySubject.set(subjectId,(group.bySubject.get(subjectId)??0)+ms);
}

// Use half-open intervals. Only segments spanning a local date boundary require
// a search for midnight, including zones whose UTC offset changes during a day.
function split(start:number,end:number,dayOf:ReturnType<typeof dayReader>,add:(day:number,ms:number)=>void) {
  while (start<end) {
    const day=dayOf(start);
    let stop=end;
    if (dayOf(end-1)!==day) {
      let lo=start+1;
      while (lo<stop) {
        const middle=Math.floor((lo+stop)/2);
        if (dayOf(middle)===day) lo=middle+1;
        else stop=middle;
      }
    }
    add(day,stop-start);
    start=stop;
  }
}

export function activity(data:Pick<Snapshot,"sessions"|"tasks">,selected:number,zone="Asia/Manila") {
  const dayOf=dayReader(zone);
  const lifetime=empty(),week=empty();
  const days=weekOf(selected,false).map(day=>({day,...empty()}));
  const byDay=new Map(days.map(entry=>[entry.day,entry]));
  const full:Entity<"sessions">[]=[];
  // The repository rejects conflicting physical duplicates before projection.
  const sessions=new Map(data.sessions.map(s=>[s.id,s]));
  for (const s of sessions.values()) {
    if (s.phase!=="focus") continue;
    if (qualifies(s)) {
      full.push(s);
      lifetime.sessions++;
      const finish=byDay.get(dayOf(Date.parse(s.endedAt)));
      if (finish) {finish.sessions++;week.sessions++;}
    }
    // Sheets validates segment order, non-overlap and activeMs on read.
    let remaining=Math.min(s.activeMs,s.plannedSeconds*1000);
    for (const [from,to] of s.segments) {
      const start=Date.parse(from);
      const amount=Math.min(remaining,Date.parse(to)-start);
      if (!(amount>0)) continue;
      remaining-=amount;
      addTime(lifetime,s.subjectId,amount);
      if (start+amount<=days[0].day-86400000 || start>=days[6].day+172800000) continue;
      split(start,start+amount,dayOf,(day,ms)=>{
        const bucket=byDay.get(day);
        if (!bucket) return;
        addTime(bucket,s.subjectId,ms);
        addTime(week,s.subjectId,ms);
      });
    }
  }
  for (const task of new Map(data.tasks.map(t=>[t.id,t])).values()) {
    if (!task.completedAt) continue;
    lifetime.tasks++;
    const day=byDay.get(dayOf(Date.parse(task.completedAt)));
    if (day) {day.tasks++;week.tasks++;}
  }
  const flowers:Bloom[]=full.sort((a,b)=>a.endedAt.localeCompare(b.endedAt)||a.id.localeCompare(b.id))
    .map(({id,endedAt,subjectId},i)=>({id,endedAt,subjectId,ordinal:i+1,species:speciesAt(i+1)}));
  const day=byDay.get(selected)!;
  return {flowers,lifetime,week,days,day,badges:achievements(lifetime),
    count:flowers.length,done:week.tasks,weekMin:Math.floor(week.activeMs/60000),todayMin:Math.floor(day.activeMs/60000)};
}
export type Report=ReturnType<typeof activity>;
