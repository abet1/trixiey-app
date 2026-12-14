"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { changeMonth, formatDay, offset, weekOf } from "@/domain/days";
import { useWorkspace } from "@/client/workspace";
import { dayPlan } from "@/domain/planner";
import { IconButton } from "./ui";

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
  const {classes,events,tasks} = dayPlan(data,value);
  const hasTasks = tasks.some(t => !t.completedAt);
  const hasEvents = !!(classes.length + events.length);
  return <button className="day" aria-current={value === today ? "date" : undefined}
    aria-label={formatDay(value, {dateStyle: "full"}) + (hasTasks ? ", open tasks" : "") + (hasEvents ? ", scheduled" : "")}
    aria-pressed={day === value} onClick={() => select(value)}>
    {!monthly && <span>{formatDay(value, {weekday:"short"})}</span>}
    <strong>{new Date(value).getUTCDate()}</strong>
    {(hasTasks || hasEvents) && <i/>}
  </button>;
}

export function Week() {
  const { day, settings:{sunday} } = useWorkspace();
  return <section aria-label="Week">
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
  return <section aria-label="Month">
    <Heading monthly/>
    <div className="month">
      {week.map(value => <span key={value}>{formatDay(value, { weekday:"short" })}</span>)}
      {week.slice(0, week.indexOf(start)).map(value => <span key={value}/>)}
      {Array.from({length:count}, (_, i) => <Day key={i} value={offset(start,i)} monthly/>)}
    </div>
  </section>;
}
