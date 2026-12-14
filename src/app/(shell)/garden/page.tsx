"use client";

import { useState } from "react";
import { Flower, Mascot } from "@/components/flowers";
import { Card, Dialog } from "@/components/ui";
import { useWorkspace } from "@/client/workspace";
import { activity } from "@/domain/planner";
import { Check } from "lucide-react";

const flowers = [
  ["Daisy", "A fresh start", "bg-vanilla"],
  ["Sunflower", "A little sunshine", "bg-peach"],
  ["Tulip", "A moment of kindness", "bg-petal"],
  ["Chamomile", "A well-earned rest", "bg-lavender"],
  ["Wildflower", "Room to grow", "bg-sage"],
] as const;

export default function Garden() {
  const { settings:{nickname},data,today,zone } = useWorkspace();
  const {count,weekMin,done,todayMin} = activity(data,today,zone);
  const stages = [1,30,3,7,14];
  const blooms = data.sessions.filter(s=>s.phase==="focus").sort((a,b)=>a.endedAt.localeCompare(b.endedAt));
  const next = Math.min(...stages.filter(n=>n>count));
  const [picked, pick] = useState<typeof flowers[number]>();
  return <>
    <h1>My little garden</h1>
    <Card className="bg-vanilla">
      <div className="flex items-center justify-center gap-4">
        <Mascot className="w-20 shrink-0"/>
        <div><h2 className="section-title">Take your time, {nickname}.</h2>
          <p className="mt-2">{count} flowers from {count} focus sessions.</p></div>
      </div>
      <div className="flower-bed" aria-hidden="true">
        {blooms.slice(-10).map((s,i)=>{
          const ordinal = Math.max(0,count-10)+i+1;
          const unlocked = Math.max(...stages.filter(n=>n<=ordinal));
          return <Flower key={s.id} species={flowers[stages.indexOf(unlocked)][0]} className="max-w-14 min-w-0"/>;
        })}
      </div>
    </Card>
    <section>
      <h2 className="section-title mb-3">Your week</h2>
      <div className="daily-summary">
        <span><strong>{weekMin} min</strong> of focus</span>
        <span><strong>{done}</strong> {done===1?"task":"tasks"} completed</span>
      </div>
      <p className="meta mt-3">{todayMin} minutes today. Every little bit helps.</p>
    </section>
    <section>
      <h2 className="section-title">Achievements</h2>
      <p className="meta mt-2 mb-4">{Number.isFinite(next) ? (next-count)+" more "+(next-count===1?"session":"sessions")+" to unlock "+flowers[stages.indexOf(next)][0]+".":"Every flower unlocked!"}</p>
      <div className="flower-grid">
        {flowers.map((entry,i) => <button aria-label={entry[0]} className={entry[2]} key={entry[0]} onClick={() => pick(entry)} aria-haspopup="dialog">
          <Flower className="w-16" species={entry[0]}/>{entry[0]}
          <span className="text-meta">{count>=stages[i]?<><Check className="inline" size={16}/> Unlocked</>:stages[i]+" sessions"}</span>
        </button>)}
      </div>
    </section>
    {picked && <Dialog title={picked[0]} onClose={() => pick(undefined)}>
      <Card className={picked[2]}><Flower className="mx-auto w-36" species={picked[0]}/></Card>
      <p className="mt-4 text-center font-bold">{picked[1]}</p>
    </Dialog>}
  </>;
}
