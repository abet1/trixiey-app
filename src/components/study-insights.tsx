"use client";

import {useState} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import {useWorkspace} from "@/client/workspace";
import {formatDay,offset} from "@/domain/days";
import {subject} from "@/domain/planner";
import {studyDuration,type Report,type Totals} from "@/domain/study";
import {IconButton} from "./ui";

const date=(day:number)=>formatDay(day,{month:"short",day:"numeric"});
const label=(day:number)=>formatDay(day,{dateStyle:"full"});
const plural=(n:number,word:string)=>n+" "+word+(n===1?"":"s");

function Summary({name,totals}:{name:string;totals:Totals}) {
  return <div className="study-summary">
    <span className="font-bold">{name}</span>
    <strong>{studyDuration(totals.activeMs)}</strong>
    <span>{plural(totals.sessions,"session")}</span>
    <span>{plural(totals.tasks,"task")}</span>
  </div>;
}

function Breakdown({totals}:{totals:Totals}) {
  const {data}=useWorkspace();
  const entries=[...totals.bySubject].sort((a,b)=>b[1]-a[1]);
  if (!entries.length) return <p className="meta">No study time recorded for this period.</p>;
  return <ul className="grid gap-3">{entries.map(([id,ms])=>{
    const course=subject(data,id);
    return <li key={id??"none"}>
      <div className="row mb-1 text-meta">
        <span className="flex min-w-0 items-center gap-2"><span className={"dot "+(course?.color??"butter")}/>
          {course?.name??(id?"Archived subject":"Unassigned")}</span>
        <strong>{studyDuration(ms)}</strong>
      </div>
      <div className="subject-track" aria-hidden><div className={"dot "+(course?.color??"butter")} style={{width:100*ms/totals.activeMs+"%"}}/></div>
    </li>;
  })}</ul>;
}

export function StudyInsights({report,select}:{report:Report;select:(day:number)=>void}) {
  const {today,zone}=useWorkspace();
  const {days,week,day}=report;
  const [daily,setDaily]=useState(false);
  const current=days.some(d=>d.day===today);
  const highest=Math.max(1,...days.map(d=>d.activeMs));
  const selected=day.day===today?"Today":date(day.day);
  return <section id="activity" aria-labelledby="activity-title" className="study-insights">
    <div className="row">
      <h2 id="activity-title" className="section-title">Study activity</h2>
      {day.day!==today && <button className="reset-day" onClick={()=>select(today)}>Today</button>}
    </div>
    <div className="row">
      <IconButton label="Previous study week" onClick={()=>select(offset(day.day,-7))}><ChevronLeft/></IconButton>
      <strong className="text-meta" aria-live="polite">{date(days[0].day)} – {formatDay(days[6].day,{month:"short",day:"numeric",year:"numeric"})}</strong>
      <IconButton label="Next study week" disabled={current} onClick={()=>select(Math.min(today,offset(day.day,7)))}><ChevronRight/></IconButton>
    </div>
    <div className="study-chart" role="group" aria-label="Daily active study time. Choose a day for details.">
      {days.map(d=>{
        const duration=studyDuration(d.activeMs);
        return <button key={d.day} type="button" aria-pressed={d.day===day.day} disabled={d.day>today}
          aria-label={[label(d.day),duration,plural(d.sessions,"session"),plural(d.tasks,"task")].join(", ")}
          onClick={()=>select(d.day)}>
          <span aria-hidden>{d.activeMs>=60000?Math.floor(d.activeMs/60000):d.activeMs?"<1":"0"}</span>
          <span className="study-column" aria-hidden>
            {!!d.activeMs && <span style={{height:(d.activeMs/highest*100)+"%"}}/>}
          </span>
          <span>{formatDay(d.day,{weekday:"short"})}</span>
        </button>;
      })}
    </div>
    <p className="meta mt-2">Active minutes · {zone}</p>
    <div className="study-totals" aria-live="polite">
      <Summary name={selected} totals={day}/>
      <Summary name={current?"This week":"Week"} totals={week}/>
    </div>
    {!week.activeMs && !week.tasks && !week.sessions && <p className="meta">A quiet week. Your garden is here whenever you’re ready.</p>}
    <div className="row gap-y-1">
      <h3 className="font-extrabold">By subject</h3>
      <div className="study-period" role="group" aria-label="Subject breakdown period">
        <button aria-pressed={daily} onClick={()=>setDaily(true)}>{selected}</button>
        <button aria-pressed={!daily} onClick={()=>setDaily(false)}>Week</button>
      </div>
    </div>
    <Breakdown totals={daily?day:week}/>
    <p className="meta mt-4">Study time includes partial focus. Only full sessions earn flowers. Breaks and pauses are excluded.</p>
  </section>;
}
