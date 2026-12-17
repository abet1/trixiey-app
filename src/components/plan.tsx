"use client";

import Link from "next/link";
import {useState} from "react";
import {ChevronRight,GraduationCap,CalendarDays} from "lucide-react";
import {useWorkspace} from "@/client/workspace";
import {formatDay,offset} from "@/domain/days";
import {dateText,dayPlan,deadlineStatus,eventStatus,eventTypes,iso,milestones,nextWeek,subject} from "@/domain/planner";
import type {Entity} from "@/domain/repository";
import {Button} from "./ui";
import {EventEditor} from "./event-editor";

function timeLabel(event:Entity<"events">,day:number) {
  if (event.allDay) return "All day";
  if (event.startDate===event.endDate) return event.startTime+" – "+event.endTime;
  if (event.startDate===iso(day)) return "From "+event.startTime+" until "+dateText(event.endDate)+" "+event.endTime;
  if (event.endDate===iso(day)) return "Until "+event.endTime;
  return "Continues";
}

export function DayDetails() {
  const {data,day,today,clock}=useWorkspace();
  const [editor,edit]=useState<Entity<"events">>();
  const entries=dayPlan(data,day).entries.filter(entry=>entry.type!=="task");
  return <section>
    <h2 className="section-title mb-2">{day===today?"Today’s schedule":formatDay(day,{weekday:"short",month:"short",day:"numeric"})}</h2>
    {entries.length ? <ul className="divide-y divide-line">{entries.map(entry=>{
      if (entry.type==="class") {
        const c=entry.record;
        return <li key={entry.key}><Link href="/schedule" className="entry">
          <span className={"dot "+entry.color}/>
          <span className="grow"><strong>{c.course.name}</strong>
            <span className="meta block">{[c.moved && "Rescheduled",c.classType,c.room||c.course.room,c.course.professor].filter(Boolean).join(" · ")}</span>
          </span>
          <span className="text-right text-meta font-bold tabular-nums">{c.startTime}<br/>{c.endTime}</span>
        </Link></li>;
      }
      const event=entry.record;
      return <li key={entry.key}><button className="entry" aria-haspopup="dialog" onClick={()=>edit(event)}>
        <span className={"dot "+entry.color}/>
        <span className="grow"><strong>{entry.title}</strong>
          <span className="meta block">{[eventTypes[event.kind],subject(data,event.subjectId)?.name,
            timeLabel(event,day),eventStatus(event,today,clock)].filter(Boolean).join(" · ")}</span>
        </span>
        <ChevronRight size={18}/>
      </button></li>;
    })}</ul> : <p className="soft meta">No classes or events scheduled.</p>}
    {editor && <EventEditor item={editor} close={()=>edit(undefined)}/>}
  </section>;
}

export function Agenda() {
  const {data,day,select,today}=useWorkspace();
  const [cursor,setCursor]=useState({start:day,selected:day});
  const start=day===cursor.selected?cursor.start:day;
  function choose(value:number,first=value) {
    setCursor({start:first,selected:value});
    select(value);
  }
  return <section aria-label="Seven-day agenda">
    <div className="row">
      <Button variant="quiet" onClick={()=>choose(offset(start,-7))}>Earlier</Button>
      <button className="reset-day" onClick={()=>choose(today)}>Today</button>
      <Button variant="quiet" onClick={()=>choose(offset(start,7))}>Later</Button>
    </div>
    {nextWeek(start).map(d=>{
      const {entries}=dayPlan(data,d);
      return <button key={d} className="entry agenda" aria-pressed={d===day} onClick={()=>choose(d,start)}>
        <strong>{formatDay(d,{weekday:"short",day:"numeric",month:"short"})}</strong>
        <span className="grid grow gap-2 text-meta">
          {!entries.length && <span className="meta">Free day</span>}
          {entries.map(e=><span className="flex items-baseline gap-2" key={e.key}>
            <span className={"dot "+e.color}/>
            <span>{e.type==="task"?(e.record.completedAt?"Completed":"Due")+(e.time?" "+e.time:""):e.time??"All day"} · {e.title}</span>
          </span>)}
        </span>
      </button>;
    })}
  </section>;
}

export function Upcoming() {
  const {data,today,clock,select}=useWorkspace();
  const {events,overdue,upcoming}=milestones(data,today,clock);
  const deadline=(task:Entity<"tasks">)=><Link key={task.id} href="/calendar" className="entry"
    onClick={()=>select(Date.parse(task.dueDate!))}>
    <span className="grow"><strong>{task.title}</strong>
      <span className="meta block">{dateText(task.dueDate!)} {task.dueTime}</span>
    </span>
    <strong className="text-meta">{deadlineStatus(task,today,clock)}</strong>
  </Link>;
  const milestone=({event,status}:typeof events[number])=><Link key={event.id} href="/calendar"
    className={"entry "+(event.kind==="exam"?"exam":"")} onClick={()=>select(Date.parse(event.startDate))}>
    {event.kind==="exam"?<GraduationCap/>:<CalendarDays/>}
    <span className="grow"><strong>{event.title}</strong>
      <span className="meta block">{eventTypes[event.kind]} · {dateText(event.startDate)}</span>
    </span>
    <strong className="text-meta">{status}</strong>
  </Link>;
  const exam=events.findIndex(m=>m.event.kind==="exam");
  if(exam>=3) events.splice(2,0,...events.splice(exam,1));
  const week=upcoming.filter(t=>t.dueDate!<=iso(offset(today,7)));
  const later=upcoming.slice(week.length);
  return <>
    {!!overdue.length && <section>
      <h2 className="section-title text-error">Overdue ({overdue.length})</h2>
      {overdue.map(deadline)}
    </section>}
    <section>
      <h2 className="section-title">Upcoming deadlines</h2>
      {week.length?week.map(deadline):<p className="meta mt-2">No other deadlines this week.</p>}
      {!!later.length && <details><summary className="cursor-pointer py-3 font-bold">Later ({later.length})</summary>
        {later.map(deadline)}</details>}
    </section>
    <section className="stack">
      <h2 className="section-title">Countdowns</h2>
      {events.length?events.slice(0,3).map(milestone):<p className="meta">No upcoming exams, breaks or countdowns.</p>}
      {events.length>3 && <details><summary className="cursor-pointer py-3 font-bold">More dates ({events.length-3})</summary>
        {events.slice(3).map(milestone)}</details>}
    </section>
  </>;
}
