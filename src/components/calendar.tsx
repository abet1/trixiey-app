"use client";

import {useRef,type TouchEvent} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { changeMonth, formatDay, offset, weekOf } from "@/domain/days";
import { useWorkspace } from "@/client/workspace";
import { dayPlan } from "@/domain/planner";
import { IconButton } from "./ui";

// Keep browser edge gestures, vertical scrolling and multi-touch zoom available.
function useCalendarSwipe(monthly:boolean) {
  const {day,select}=useWorkspace();
  const start=useRef<{x:number;y:number}|null>(null);
  return {
    onTouchStart(event:TouchEvent) {
      const t=event.touches[0];
      start.current=event.touches.length===1 && t.clientX>24 && t.clientX<window.innerWidth-24
        ?{x:t.clientX,y:t.clientY}:null;
    },
    onTouchCancel(){start.current=null;},
    onTouchEnd(event:TouchEvent) {
      const first=start.current;
      start.current=null;
      if(!first || event.touches.length) return;
      const end=event.changedTouches[0];
      const dx=end.clientX-first.x;
      if(Math.abs(dx)<60 || Math.abs(dx)<2*Math.abs(end.clientY-first.y)) return;
      const by=dx<0?1:-1;
      select(monthly?changeMonth(day,by):offset(day,by*7));
    },
  };
}

function Heading({ monthly = false }: { monthly?: boolean }) {
  const { day, today, select } = useWorkspace();
  const unit = monthly ? "month" : "week";
  const move = (by: number) => select(monthly ? changeMonth(day, by) : offset(day, by * 7));
  return <div className="row">
    <h2 className="section-title" aria-live="polite">{formatDay(day, {month:"long", year:"numeric"})}</h2>
    <div className="flex items-center">
      {day !== today && <button className="reset-day" onClick={() => select(today)}>Today</button>}
      <IconButton label={`Previous ${unit}`} onClick={() => move(-1)}><ChevronLeft/></IconButton>
      <IconButton label={`Next ${unit}`} onClick={() => move(1)}><ChevronRight/></IconButton>
    </div>
  </div>;
}

function Day({ value, monthly = false }: { value: number; monthly?: boolean }) {
  const { day, today, select, data } = useWorkspace();
  const {entries}=dayPlan(data,value);
  const summary=entries.map(e=>e.type==="task"?(e.record.completedAt?"completed task":"due task"):e.type==="event"?e.record.kind:"class");
  return <button className="day" aria-current={value === today ? "date" : undefined}
    aria-label={[formatDay(value,{dateStyle:"full"}),...summary].join(", ")}
    aria-pressed={day === value} onClick={() => select(value)}>
    {!monthly && <span>{formatDay(value, {weekday:"short"})}</span>}
    <strong>{new Date(value).getUTCDate()}</strong>
    {!!entries.length && <span className="calendar-dots" aria-hidden>
      {entries.slice(0,3).map(e=><i className={"dot "+e.color} key={e.key}/>)}
    </span>}
  </button>;
}

export function Week() {
  const { day, settings:{sunday} } = useWorkspace();
  return <section aria-label="Week" {...useCalendarSwipe(false)}>
    <Heading/>
    <div className="week">
      {weekOf(day, sunday).map(value => <Day key={value} value={value}/>)}
    </div>
  </section>;
}

export function Month() {
  const { day, settings:{sunday} } = useWorkspace();
  const date = new Date(day);
  const start = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const count = new Date(offset(changeMonth(start, 1), -1)).getUTCDate();
  const week = weekOf(start, sunday);
  return <section aria-label="Month" {...useCalendarSwipe(true)}>
    <Heading monthly/>
    <div className="month">
      {week.map(value => <span key={value}>{formatDay(value, { weekday:"short" })}</span>)}
      {week.slice(0, week.indexOf(start)).map(value => <span key={value}/>)}
      {Array.from({length:count}, (_, i) => <Day key={i} value={offset(start,i)} monthly/>)}
    </div>
  </section>;
}
