"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Plus, CalendarPlus, GraduationCap } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import { formatDay,offset } from "@/domain/days";
import { dateText,dayPlan,iso,nextWeek,subject } from "@/domain/planner";
import type { AcademicEvent, Entity } from "@/domain/repository";
import { BottomSheet, Button, ConfirmationDialog, Input, Select, TextArea } from "./ui";
import { SubjectOptions } from "./tasks";

function EventEditor({item,close}:{item?:Entity<"events">;close:()=>void}) {
  const {day,repo,commit,select} = useWorkspace();
  const [error,setError] = useState("");
  const [removing,remove] = useState(false);
  const [start,date] = useState(item?.startDate ?? iso(day));
  const [end,until] = useState(item?.endDate ?? start);
  return <BottomSheet title={item?"Edit event":"Add event"} onClose={close}>
    <form className="stack" onSubmit={e=>{
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const read = (key:string) => String(fields.get(key)||"").trim();
      const startTime = read("start")||null, endTime = read("end")||null;
      if (!read("title")) return setError("Enter an event name.");
      if (!!startTime !== !!endTime) return setError("Set both times or leave both blank.");
      if (start>end || (start===end && startTime && endTime && startTime>=endTime)) return setError("End must follow the start.");
      commit(repo.save("events",{kind:read("kind") as AcademicEvent["kind"],title:read("title"),
        startDate:start,endDate:end,startTime,endTime,notes:read("notes"),subjectId:read("subject")||null},item),
        item?"Event updated":"Event added");
      select(Date.parse(start));close();
    }}>
      <Input label="Event name" name="title" maxLength={160} defaultValue={item?.title}/>
      <Select label="Type" name="kind" defaultValue={item?.kind}>
        <option value="event">Event</option><option value="exam">Exam</option><option value="break">Semester break</option><option value="countdown">Countdown</option>
      </Select>
      <Select label="Subject" name="subject" defaultValue={item?.subjectId??""}><SubjectOptions/></Select>
      <div className="pair">
        <Input type="date" required label="Starts" value={start} onChange={e=>{
          if (end===start || end<e.target.value) until(e.target.value);
          date(e.target.value);
        }}/>
        <Input type="date" required label="Ends" value={end} onChange={e=>until(e.target.value)}/>
        <Input type="time" label="Start time" name="start" defaultValue={item?.startTime??""}/>
        <Input type="time" label="End time" name="end" defaultValue={item?.endTime??""}/>
      </div>
      <p className="meta">Leave both times blank for an all-day event.</p>
      <TextArea label="Notes" name="notes" defaultValue={item?.notes} rows={2}/>
      {error && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit">{item?"Save changes":"Add event"}</Button>
      {item && <Button variant="quiet" onClick={()=>remove(true)}>Delete event</Button>}
    </form>
    {item && removing && <ConfirmationDialog title="Delete event?" confirmLabel="Delete" onClose={()=>remove(false)}
      onConfirm={()=>{commit(repo.archive("events",item),"Event removed");close();}}>
      Remove “{item.title}” from every calendar view?
    </ConfirmationDialog>}
  </BottomSheet>;
}

export function DayDetails() {
  const {data,day,today} = useWorkspace();
  const {classes,events} = dayPlan(data,day);
  const [editor,edit] = useState<Entity<"events">|"new">();
  const entries = [
    ...classes.map(c=>({key:c.id, time:c.startTime, element:
      <Link href="/schedule" className="entry">
        <span className={"dot "+c.course.color}/>
        <span className="grow"><strong>{c.course.name}</strong>
          <span className="meta block">{[c.room||c.course.room,c.course.professor].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="text-right text-meta font-bold tabular-nums">{c.startTime}<br/>{c.endTime}</span>
      </Link>})),
    ...events.map(e=>({key:e.id,time:e.startTime||"",element:
      <button className="entry" aria-haspopup="dialog" onClick={()=>edit(e)}>
        <span className="dot butter"/>
        <span className="grow"><strong>{e.title}</strong>
          <span className="meta block capitalize">{[e.kind,subject(data,e.subjectId)?.name,e.startTime?e.startTime+" – "+e.endTime:"All day"].filter(Boolean).join(" · ")}</span>
        </span>
        <ChevronRight size={18}/>
      </button>})),
  ].sort((a,b)=>a.time.localeCompare(b.time));
  return <section>
    <div className="row mb-2">
      <h2 className="section-title">{day===today ? "Today’s schedule":formatDay(day,{weekday:"short",month:"short",day:"numeric"})}</h2>
      <Button variant="quiet" aria-haspopup="dialog" onClick={()=>edit("new")}><Plus size={18}/>Add event</Button>
    </div>
    {entries.length ? <ul className="divide-y divide-line">{entries.map(e=><li key={e.key}>{e.element}</li>)}</ul> :
      <p className="soft meta">No classes or events scheduled.</p>}
    {editor && <EventEditor item={editor==="new"?undefined:editor} close={()=>edit(undefined)}/>}
  </section>;
}

export function Agenda() {
  const {data,day,select,today} = useWorkspace();
  const [cursor,setCursor] = useState({start:day,selected:day});
  const start = day===cursor.selected ? cursor.start : day;
  const setStart = (value:number) => setCursor({start:value,selected:day});
  const dates = nextWeek(start);
  return <section>
    <div className="row">
      <Button variant="quiet" onClick={()=>setStart(offset(start,-7))}>Earlier</Button>
      <button className="reset-day" onClick={()=>{setStart(today);select(today);}}>Today</button>
      <Button variant="quiet" onClick={()=>setStart(offset(start,7))}>Later</Button>
    </div>
    {dates.map(d=>{
      const {classes,events,tasks} = dayPlan(data,d);
      const labels = [...classes.map(c=>c.course.name),...events.map(e=>e.title),...tasks.map(t=>(t.completedAt?"✓ ":"")+t.title)];
      return <button key={d} className="entry agenda" aria-pressed={d===day} onClick={()=>{setCursor({start,selected:d});select(d);}}>
        <strong>{formatDay(d,{weekday:"short",day:"numeric",month:"short"})}</strong>
        <span className="meta">{labels.join(" · ")||"Free day"}</span>
      </button>;
    })}
  </section>;
}

export function Upcoming() {
  const {data,today,select} = useWorkspace();
  const exam = data.events.filter(e=>e.kind==="exam" && e.startDate>=iso(today)).sort((a,b)=>a.startDate.localeCompare(b.startDate))[0];
  const tasks = data.tasks.filter(t=>!t.completedAt && t.dueDate && t.dueDate<=iso(offset(today,7)) && t.dueDate!==iso(today))
    .sort((a,b)=>a.dueDate!.localeCompare(b.dueDate!));
  const days = exam && (Date.parse(exam.startDate)-today)/86400000;
  return <section className="stack">
    <h2 className="section-title">Upcoming deadlines</h2>
    {!tasks.length && <p className="meta">No other deadlines this week.</p>}
    {tasks.map(t=><Link key={t.id} href="/calendar" className="entry" onClick={()=>select(Date.parse(t.dueDate!))}>
      <CalendarPlus size={19}/><strong className="grow">{t.title}</strong>
      <span className={t.dueDate!<iso(today)?"text-error":"meta"}>{t.dueDate!<iso(today)?"Overdue · ":""}{dateText(t.dueDate!)}</span>
    </Link>)}
    {exam ? <Link href="/calendar" className="entry exam" onClick={()=>select(Date.parse(exam.startDate))}>
      <GraduationCap/><span className="grow"><strong>{exam.title}</strong><span className="meta block">{dateText(exam.startDate)}</span></span>
      <strong>{days===0?"Today":days===1?"Tomorrow":days+" days"}</strong>
    </Link> : <p className="meta">No upcoming exams.</p>}
  </section>;
}
