"use client";

import {useState} from "react";
import {ArrowLeft,ArrowUpRight,ChevronRight} from "lucide-react";
import {useWorkspace} from "@/client/workspace";
import {Button,Dialog} from "@/components/ui";
import {Envelope} from "@/components/envelope";
import {Flower} from "@/components/flowers";
import {formatDay} from "@/domain/days";
import {iso} from "@/domain/planner";
import type {Entity} from "@/domain/repository";

const dateLabel=(date:string)=>formatDay(Date.parse(date),{month:"long",day:"numeric",year:"numeric"});
function subject(m:Entity<"messages">) {
  return m.title || (m.kind==="dedication"?"Made for You":m.kind==="daily"?"A little reminder":"A letter for you");
}

export default function Letters() {
  const {today,data,settings}=useWorkspace();
  const [selected,open]=useState<string>();
  const daily=data.messages.find(m=>m.kind==="daily" && m.showOn===iso(today));
  const permanent=data.messages.find(m=>m.kind==="dedication");
  const letters=data.messages.filter(m=>m.kind==="letter");
  const current=data.messages.find(m=>m.id===selected);
  const close=()=>open(undefined);

  return <>
    <header>
      <h1>Letters</h1>
      <p className="meta">A little mail for {settings.nickname}</p>
    </header>
    <section className="daily-paper">
      <Flower species="Tulip" className="w-12 shrink-0 -rotate-12"/>
      <div className="min-w-0">
        <h2 className="text-meta font-extrabold text-success">Today’s encouragement</h2>
        {daily ? <button className="min-h-touch text-left" onClick={()=>open(daily.id)} aria-haspopup="dialog">
          <span className="line-clamp-4 leading-relaxed">{daily.body}</span>
          <span className="inline-flex items-center gap-1 text-meta font-bold text-action">Read note <ArrowUpRight size={16} aria-hidden/></span>
        </button> : <p className="mt-1">No note today. Take a moment for yourself.</p>}
      </div>
    </section>
    <section id="made-for-you" className="keepsake">
      <Envelope/>
      <div className="min-w-0">
        <h2 className="section-title">Made for You</h2>
        {permanent ? <>
          <p className="mt-1 mb-3 text-meta">Yours to read anytime.</p>
          <button className="button primary" aria-haspopup="dialog" onClick={()=>open(permanent.id)}>Open letter</button>
        </> : <p className="mt-2">Your keepsake letter will have a permanent home here.</p>}
      </div>
    </section>
    <section>
      <h2 className="section-title mb-2">Special letters</h2>
      {letters.length===0 && <p className="meta">Your mailbox is quiet. New letters will appear here when they’re ready.</p>}
      {letters.map(m=><button key={m.id} className="mail-row" aria-haspopup="dialog" onClick={()=>open(m.id)}>
        <Envelope/>
        <span className="min-w-0">
          <strong>{subject(m)}</strong>
          {m.showOn && <time dateTime={m.showOn} className="block meta">{dateLabel(m.showOn)}</time>}
        </span>
        <ChevronRight aria-hidden className="ml-auto shrink-0" size={18}/>
      </button>)}
    </section>
    {current && <Dialog title={subject(current)} onClose={close}>
      <article className="stationery">
        <Envelope opened/>
        {current.showOn && <time className="meta" dateTime={current.showOn}>{dateLabel(current.showOn)}</time>}
        <p dir="auto">{current.body}</p>
        <Button variant="quiet" onClick={close}><ArrowLeft size={16} aria-hidden/>Back to letters</Button>
      </article>
    </Dialog>}
  </>;
}
