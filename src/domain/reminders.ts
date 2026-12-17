import {civilDay,offset} from "./days";
import {localClock} from "./greeting";
import {dateKey,occurrences} from "./recurrence";
import type {Snapshot} from "./repository";

export type PushChoices={
  daily:boolean; exams:boolean; assignments:boolean; classes:boolean; encourage:boolean;
  detailed:boolean; quiet:boolean; from:string; until:string;
};
export const defaults:PushChoices={daily:true,exams:true,assignments:true,classes:false,encourage:false,
  detailed:false,quiet:true,from:"22:00",until:"07:00"};
export type Reminder={
  kind:"digest"|"exam"|"deadline"|"class"|"test"; key:string; body:string;
  route:"/"|"/calendar"|"/tasks"|"/notifications"; ttl:number;
};
export function isQuiet(time:string,p:PushChoices) {
  return p.quiet && (p.from<p.until ? time>=p.from && time<p.until : time>=p.from || time<p.until);
}
const minute=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3));
export function lifetime(now:Date,clock:string,p:PushChoices,minutes:number) {
  const quietIn=p.quiet?(minute(p.from)-minute(clock)+1440)%1440:1440;
  return Math.min(minutes,quietIn)*60-now.getUTCSeconds();
}
const count=(n:number,label:string)=>n+" "+label+(n===1?"":label==="class"?"es":"s");
const generic="You have a reminder in Bloom.";

// One daily delivery and at most one advance alert per evaluation.
// Use local calendar minutes for display windows, never the server's local timezone.
export function reminders(data:Snapshot,p:PushChoices,now:Date,zone:string,source:"daily"|"script"):Reminder[] {
  const clock=localClock(now,zone);
  if(isQuiet(clock,p)) return [];
  const day=civilDay(now,zone),today=dateKey(day),minutes=minute(clock);
  const left=(date:string,time:string)=>(Date.parse(date)-day)/60000+minute(time)-minutes;
  const classes=occurrences(data,day,offset(day,2));
  const exams=data.events.filter(e=>e.kind==="exam" && e.startDate>=today);
  const tasks=data.tasks.filter(t=>!t.completedAt && t.dueDate && t.dueDate>=today);
  const safeTtl=(m:number)=>lifetime(now,clock,p,m);

  if(source==="daily") {
    const parts:string[]=[];
    if(p.daily) parts.push(count(classes.filter(c=>c.date===today && c.endTime>clock).length,"class")+" left today");
    const upcoming=(d:number)=>d>0 && d<=1440;
    const tests=exams.filter(e=>e.startTime?upcoming(left(e.startDate,e.startTime)):e.startDate===today);
    const work=tasks.filter(t=>t.dueTime?upcoming(left(t.dueDate!,t.dueTime)):t.dueDate===today);
    if(p.exams && tests.length) parts.push(count(tests.length,"exam")+" coming up");
    if(p.assignments && work.length) parts.push(count(work.length,"assignment")+" due soon");
    if(p.encourage) parts.push("Small steps count, too");
    if(!parts.length) return [];
    return [{kind:"digest",key:today,route:"/",ttl:safeTtl(Math.min(60,1440-minutes)),
      body:p.detailed?parts.join(". ")+".":p.encourage?"Take a little moment for yourself. Open Bloom.":"Your Bloom update is ready."}];
  }
  const candidates:{item:Reminder;remaining:number}[]=[];
  function add(kind:"class"|"exam"|"deadline",id:string,date:string,time:string|null,title:string,lead:number) {
    if(!time) return;
    const remaining=left(date,time);
    // Late ticks have a bounded grace period and never revive a passed deadline.
    if(remaining<=0 || remaining>lead || lead-remaining>=30) return;
    candidates.push({remaining,item:{kind,key:id+"/"+date+"/"+time,
      route:kind==="deadline"?"/tasks":"/calendar",ttl:safeTtl(Math.min(15,remaining)),
      body:p.detailed?title.slice(0,100)+" · "+time:generic}});
  }
  if(p.exams) for(const e of exams) add("exam",e.id,e.startDate,e.startTime,e.title,60);
  if(p.assignments) for(const t of tasks) add("deadline",t.id,t.dueDate!,t.dueTime,t.title,60);
  if(p.classes) for(const c of classes) add("class",c.key,c.date,c.startTime,c.course.name,30);
  return candidates.sort((a,b)=>a.remaining-b.remaining || a.item.key.localeCompare(b.item.key)).map(c=>c.item);
}
