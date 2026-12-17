"use client";

import {useState} from "react";
import {ChevronLeft,ChevronRight,CalendarDays} from "lucide-react";
import {useWorkspace} from "@/client/workspace";
import {formatDay,offset,weekOf} from "@/domain/days";
import {dateText,iso} from "@/domain/planner";
import {occurrences,type Meeting} from "@/domain/recurrence";
import type {Collections,Entity} from "@/domain/repository";
import {useAcademicSave} from "./academic-save";
import {BottomSheet,Button,EmptyState,IconButton,Input,Select} from "./ui";

type Target={scheduleId:string;originalDate:string};

function ChangeMeeting({target,close}:{target:Target;close:()=>void}) {
  const {data,repo}=useWorkspace();
  const {busy,error,fail,run,reset,overlap}=useAcademicSave(close);
  const [intent]=useState(()=>({id:crypto.randomUUID(),operation:crypto.randomUUID()}));
  const slot=data.schedules.find(s=>s.id===target.scheduleId)!;
  const course=data.subjects.find(s=>s.id===slot.subjectId)!;
  const term=data.semesters.find(t=>t.id===course.semesterId)!;
  const prior=data.exceptions.find(e=>e.scheduleId===slot.id && e.originalDate===target.originalDate);
  const [action,choose]=useState<Collections["exceptions"]["action"]>(prior?.action==="cancel"?"restore":"move");
  return <BottomSheet protectDraft title="Change one class" onClose={()=>{if (!busy) close();}}>
    <form className="stack" onChange={reset} onSubmit={e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      const read=(key:string)=>String(fields.get(key)??"").trim();
      const moving=action==="move";
      if (moving && read("start")>=read("end")) return fail("End time must be after the start.");
      const change:Collections["exceptions"]={...target,action,newDate:moving?read("date"):null,
        startTime:moving?read("start"):null,endTime:moving?read("end"):null,room:moving?read("room")||null:null};
      void run(()=>repo.save("exceptions",change,prior,overlap,intent),
        action==="move"?"Class rescheduled":action==="cancel"?"Class cancelled":"Class restored");
    }}>
      <p><strong>{course.name}</strong><br/>Originally {target.originalDate} · {slot.startTime}–{slot.endTime}</p>
      <fieldset disabled={busy} className="stack">
        <Select label="Change" value={action} onChange={e=>choose(e.target.value as typeof action)}>
          <option value="move">Reschedule</option>
          {prior?.action!=="cancel" && <option value="cancel">Cancel this class</option>}
          {prior && prior.action!=="restore" && <option value="restore">Restore original time</option>}
        </Select>
        {action==="move" && <>
          <Input type="date" label="Meeting date" name="date" required min={term.startDate} max={term.endDate}
            defaultValue={prior?.newDate??target.originalDate}/>
          <div className="pair">
            <Input label="Start time" type="time" name="start" required defaultValue={prior?.startTime??slot.startTime}/>
            <Input label="End time" type="time" name="end" required defaultValue={prior?.endTime??slot.endTime}/>
          </div>
          <Input label="Classroom" name="room" maxLength={160} defaultValue={prior?.room??slot.room} placeholder={course.room}/>
        </>}
      </fieldset>
      {error && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit" disabled={busy}>{busy?"Saving…":overlap?"Save anyway":action==="move"?"Reschedule class":
        action==="cancel"?"Confirm cancellation":"Restore class"}</Button>
    </form>
  </BottomSheet>;
}

export function Timetable() {
  const {data,day,today,settings,zone}=useWorkspace();
  const [cursor,browse]=useState(day);
  const [target,change]=useState<Target>();
  const [list,toggle]=useState(false);
  const week=weekOf(cursor,settings.sunday);
  const meetings=occurrences(data,week[0],offset(week[6],1));
  const changes=data.exceptions.filter(e=>e.action!=="restore").sort((a,b)=>a.originalDate.localeCompare(b.originalDate));
  function open(slot:Entity<"schedules">,originalDate:string) {change({scheduleId:slot.id,originalDate});}
  function lesson(m:Meeting) {
    return <button key={m.key} className="lesson" aria-haspopup="dialog" onClick={()=>open(m,m.originalDate)}>
      <span className={"dot "+m.course.color}/>
      <span className="min-w-0">
        <span className="block font-bold tabular-nums">{m.startTime}–{m.endTime}</span>
        <strong>{m.course.name}</strong>
        <span className="meta block">{[m.classType,m.room||m.course.room,m.moved && "Moved from "+dateText(m.originalDate)].filter(Boolean).join(" · ")}</span>
        {list && m.notes && <span className="block text-meta">{m.notes}</span>}
      </span>
    </button>;
  }
  return <section aria-label="Weekly timetable" className="stack">
      <div className="row timetable-heading">
      <div>
        <h2 className="section-title" aria-live="polite">{dateText(iso(week[0]))} – {dateText(iso(week[6]))}</h2>
        <p className="meta">{formatDay(cursor,{year:"numeric"})} · {zone}</p>
      </div>
      <div className="flex items-center">
        <IconButton label="Previous week" onClick={()=>browse(offset(cursor,-7))}><ChevronLeft/></IconButton>
        <Button variant="quiet" onClick={()=>browse(today)}>Today</Button>
        <IconButton label="Next week" onClick={()=>browse(offset(cursor,7))}><ChevronRight/></IconButton>
      </div>
    </div>
    <div className="row">
      <div className="tabs timer-modes grow" role="group" aria-label="Schedule view">
        <button aria-pressed={!list} onClick={()=>toggle(false)}>Timetable</button>
        <button aria-pressed={list} onClick={()=>toggle(true)}>List</button>
      </div>
      <label className="jump-date">
        <CalendarDays size={20} aria-hidden/><span>Jump</span>
        <input type="date" aria-label="Jump to date" value={iso(cursor)} onChange={e=>{
          if (e.target.value) browse(Date.parse(e.target.value));
        }}/>
      </label>
    </div>
    {!meetings.length ? <EmptyState title="No classes this week">Try another week or add a class.</EmptyState> :
      <div className={list?"stack":"week-classes"}>
        {week.map(d=>{
          const slots=meetings.filter(m=>m.date===iso(d));
          if (list && !slots.length) return null;
          return <section key={d} className={list?"day-list":"weekday"} aria-current={d===today?"date":undefined}>
            <h3 className="font-bold">{list?formatDay(d,{weekday:"long",month:"short",day:"numeric"}):
              <><span className="block text-meta">{formatDay(d,{weekday:"short"})}</span>{formatDay(d,{day:"numeric"})}</>}</h3>
            <div>{slots.length?slots.map(lesson):<span className="meta">Free</span>}</div>
          </section>;
        })}
      </div>}
    {changes.length>0 && <details>
      <summary className="cursor-pointer py-3 font-bold">Changed classes ({changes.length})</summary>
      {changes.map(e=>{
        const slot=data.schedules.find(s=>s.id===e.scheduleId);
        if (!slot) return null;
        const course=data.subjects.find(s=>s.id===slot.subjectId);
        return <button key={e.id} className="entry" aria-haspopup="dialog" onClick={()=>open(slot,e.originalDate)}>
          <span><strong>{course?.name}</strong><span className="meta block">{e.originalDate} · {e.action==="cancel"?"Cancelled":"Moved to "+e.newDate}</span></span>
        </button>;
      })}
    </details>}
    {target && <ChangeMeeting target={target} close={()=>change(undefined)}/>}
  </section>;
}
