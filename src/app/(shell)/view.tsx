"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import { activity,dayPlan } from "@/domain/planner";
import { DayDetails,Upcoming } from "@/components/plan";
import { BookHeart, CheckCircle2, Timer } from "lucide-react";
import { Meadow } from "@/components/meadow";
import { Week } from "@/components/calendar";
import { TaskSection } from "@/components/tasks";

export default function Home() {
  const {settings,data,today,zone,timer} = useWorkspace();
  const {todayMin} = activity(data,today,zone);
  const tasks = dayPlan(data,today).tasks;
  const daily = data.messages.filter(m=>m.kind==="daily");
  const note = daily[(today/86400000)%daily.length];
  return <>
    <header className="welcome">
      <Meadow/>
      <div className="relative">
        <h1>Hello, {settings.nickname}!
          <svg viewBox="0 0 40 40" aria-hidden="true" className="ml-2 inline-block w-[.79em] align-baseline">
            <path d="M15 35C-7 10 6 -5 18 14C37 -7 50 18 15 35Z" fill="#f5aaa0" stroke="#bf6958" strokeWidth="2.4" strokeLinejoin="round"/>
          </svg>
        </h1>
        <p>{"A little space to grow."}</p>
        <Link href="/focus" className="button primary">
          <Play size={16} fill="currentColor" aria-hidden/>{timer.end || timer.left!==timer.total ? "View timer":"Start focus"}
        </Link>
      </div>
    </header>
    <div className="daily-summary">
      <Link href="/tasks"><CheckCircle2 size={19}/><span><strong>{tasks.filter(t=>t.completedAt).length} of {tasks.length}</strong> done today</span></Link>
      <Link href="/focus"><Timer size={19}/><span><strong>{todayMin} min</strong> focused</span></Link>
    </div>
    <Week/>
    <DayDetails/>
    <TaskSection compact/>
    <Upcoming/>
    {note && <Link href="/letters" className="entry letter">
      <BookHeart/><span><strong>{note.title}</strong><span className="block">{note.body}</span></span>
    </Link>}
  </>;
}
