"use client";

import {useMemo,useState,useSyncExternalStore} from "react";
import Link from "next/link";
import {useWorkspace} from "@/client/workspace";
import {activity,studyDuration} from "@/domain/study";
import {GardenPlot} from "@/components/garden-plot";
import {Achievements} from "@/components/achievements";
import {StudyInsights} from "@/components/study-insights";

export default function Garden() {
  const {data,today,zone,focus}=useWorkspace();
  const {book:{pending}}=useSyncExternalStore(focus.subscribe,focus.snapshot,focus.snapshot);
  const [chosen,choose]=useState<number>();
  const selected=chosen??today;
  const report=useMemo(()=>activity(data,selected,zone),[data,selected,zone]);
  const {flowers,count,lifetime}=report;
  const next=report.badges.slice(0,3).find(b=>!b.earned);
  return <>
    <header>
      <h1>My Little Garden</h1>
      <p className="mt-1">{count===1?"1 flower from 1 focus session.":count+" flowers from "+count+" focus sessions."}</p>
    </header>
    <div>
      <GardenPlot flowers={flowers}/>
      {count>0 && next && <p className="meta mt-3 text-center">{next.goal-count} more {next.goal-count===1?"session":"sessions"} to unlock {next.name.toLowerCase()}.</p>}
    </div>
    {!!pending.length && <Link href="/focus" className="text-meta font-bold underline">
      {pending.length} pending sync · Check session history
    </Link>}
    <section aria-label="All-time totals" className="garden-lifetime">
      <span><strong>{studyDuration(lifetime.activeMs)}</strong> studied</span>
      <span><strong>{lifetime.tasks}</strong> {lifetime.tasks===1?"task":"tasks"} done</span>
      <span><strong>{lifetime.sessions}</strong> full {lifetime.sessions===1?"session":"sessions"}</span>
    </section>
    <StudyInsights report={report} select={value=>choose(value===today?undefined:value)}/>
    <Achievements badges={report.badges}/>
    <p className="text-center font-bold text-success">Your flowers stay, even on the days you rest.</p>
  </>;
}
