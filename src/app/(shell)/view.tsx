"use client";

import Link from "next/link";
import {greeting} from "@/domain/greeting";
import {WelcomeTour} from "@/components/welcome-tour";
import { useWorkspace } from "@/client/workspace";
import { dayPlan,iso } from "@/domain/planner";
import { DayDetails,Upcoming } from "@/components/plan";
import { BookHeart, CheckCircle2, Flower2, Play } from "lucide-react";
import { Meadow } from "@/components/meadow";
import { Week } from "@/components/calendar";
import { TaskSection } from "@/components/tasks";
import {QuickAdd} from "@/components/event-editor";

export default function Home() {
  const {settings,data,today,timer,clock} = useWorkspace();
  const tasks = dayPlan(data,today).tasks;
  const note=data.messages.find(m=>m.kind==="daily" && m.showOn===iso(today));
  return <>
    <header className="welcome">
      <Meadow showMascot={settings.showMascot}/>
      <div className="relative min-w-0 wrap-anywhere">
        <h1>{greeting(settings,clock)}
          <svg viewBox="0 0 40 40" aria-hidden="true" className="ml-2 inline-block w-[.79em] align-baseline">
            <path d="M15 35C-7 10 6 -5 18 14C37 -7 50 18 15 35Z" fill="#f5aaa0" stroke="#bf6958" strokeWidth="2.4" strokeLinejoin="round"/>
          </svg>
        </h1>
        <p>{"A little space to grow."}</p>
        <Link href="/focus" className="button primary">
          <Play size={16} fill="currentColor" aria-hidden/>{timer.run ? "View timer":"Start focus"}
        </Link>
      </div>
    </header>
    {!settings.welcomeDone && <WelcomeTour/>}
    <div className="daily-summary">
      <Link href="/tasks?view=today"><CheckCircle2 size={19}/><span>{tasks.length?<><strong>{tasks.filter(t=>t.completedAt).length} of {tasks.length}</strong> done today</>:"No tasks due today"}</span></Link>
      <Link href="/garden"><Flower2 size={19} aria-hidden/>See my flowers</Link>
    </div>
    <QuickAdd/>
    <Week/>
    <DayDetails/>
    <TaskSection compact/>
    <Upcoming/>
    {note ? <Link href="/letters" className="entry letter">
      <BookHeart/><span><strong>{note.title || "A little reminder"}</strong><span className="line-clamp-3 wrap-anywhere">{note.body}</span></span>
    </Link> : <Link className="menu-line" href="/letters"><BookHeart/>Visit Letters</Link>}
  </>;
}
