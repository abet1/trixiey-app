import {offset} from "./days";
import type {Entity,Snapshot} from "./repository";

type Slot=Entity<"schedules">;
type Series=ReturnType<typeof series>[number];
export const dateKey=(value:number)=>new Date(value).toISOString().slice(0,10);
export const weekday=(day:number)=>new Date(day).getUTCDay()||7;
export const firstMatch=(from:number,target:number)=>offset(from,(target-weekday(from)+7)%7);
export const intersects=(a:Pick<Slot,"startTime"|"endTime">,b:Pick<Slot,"startTime"|"endTime">)=>
  a.startTime<b.endTime && b.startTime<a.endTime;

function series(data:Snapshot) {
  return data.schedules.flatMap(slot=>{
    const course=data.subjects.find(c=>c.id===slot.subjectId);
    const term=data.semesters.find(t=>t.id===course?.semesterId);
    if (!course || !term) return [];
    const from=Math.max(Date.parse(term.startDate),Date.parse(slot.validFrom??term.startDate));
    const to=Math.min(Date.parse(term.endDate),Date.parse(slot.validTo??term.endDate));
    const changes=data.exceptions.filter(e=>e.scheduleId===slot.id && e.action!=="restore");
    return [{slot,course,from,to,changes,overridden:new Set(changes.map(e=>e.originalDate))}];
  });
}

function regular(s:Series,day:number) {
  const originalDate=dateKey(day);
  return {...s.slot,course:s.course,date:originalDate,originalDate,moved:false,key:s.slot.id+"/"+originalDate};
}
export type Meeting=ReturnType<typeof regular>;

function moved(s:Series):Meeting[] {
  return s.changes.flatMap(e=>{
    if (e.action!=="move" || !e.newDate || !e.startTime || !e.endTime) return [];
    return [{...regular(s,Date.parse(e.originalDate)),date:e.newDate,moved:true,
      startTime:e.startTime,endTime:e.endTime,room:e.room??s.slot.room}];
  });
}

// Half-open civil date range. A move into this window may originate in another week.
export function occurrences(data:Snapshot,from:number,until:number) {
  const result:Meeting[]=[];
  for (const s of series(data)) {
    for(let d=firstMatch(Math.max(s.from,from),s.slot.weekday);d<=s.to && d<until;d=offset(d,7)) {
      if (!s.overridden.has(dateKey(d))) result.push(regular(s,d));
    }
    for (const m of moved(s)) if (Date.parse(m.date)>=from && Date.parse(m.date)<until) result.push(m);
  }
  return result.sort((a,b)=>a.date.localeCompare(b.date)||a.startTime.localeCompare(b.startTime)||a.key.localeCompare(b.key));
}

export function nextMeeting(data:Snapshot,id:string,start:number,clock="00:00") {
  const s=series(data).find(s=>s.slot.id===id);
  if (!s) return;
  const candidates=moved(s).filter(m=>m.date+m.startTime>=dateKey(start)+clock);
  for (let d=firstMatch(Math.max(start,s.from),s.slot.weekday);d<=s.to;d=offset(d,7)) {
    if ((d>start || s.slot.startTime>=clock) && !s.overridden.has(dateKey(d))) {candidates.push(regular(s,d));break;}
  }
  return candidates.sort((a,b)=>(a.date+a.startTime).localeCompare(b.date+b.startTime))[0];
}

// Check changed meetings only. Weekly pairs need at most one more probe than
// the number of exceptions, even when the requested term spans years.
export function conflict(data:Snapshot,ids:Set<string>,original?:string) {
  const all=series(data);
  for (const a of all.filter(s=>ids.has(s.slot.id))) {
    const dates=new Set<number>();
    if (original) dates.add(Date.parse(original));
    for (const m of moved(a)) if (!original || m.originalDate===original) dates.add(Date.parse(m.date));
    if (!original) {
      for (const b of all) {
        for (const m of moved(b)) dates.add(Date.parse(m.date));
        if (a===b || a.slot.weekday!==b.slot.weekday || !intersects(a.slot,b.slot)) continue;
        const start=firstMatch(Math.max(a.from,b.from),a.slot.weekday);
        for (let d=start;d<=Math.min(a.to,b.to);d=offset(d,7)) {
          if (!a.overridden.has(dateKey(d)) && !b.overridden.has(dateKey(d))) {dates.add(d);break;}
        }
      }
    }
    for (const date of dates) {
      const meetings=occurrences(data,date,offset(date,1));
      for (const m of meetings) {
        if (m.id!==a.slot.id || (original && m.originalDate!==original)) continue;
        const other=meetings.find(x=>x.key!==m.key && intersects(m,x));
        if (other) return other;
      }
    }
  }
}
