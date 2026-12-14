"use client";

import { useState } from "react";
import { Mail, MailOpen } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import { Card, Dialog, EmptyState } from "@/components/ui";
import { FloralCorner } from "@/components/flowers";
import { iso } from "@/domain/planner";
import type { Entity } from "@/domain/repository";

export default function Letters() {
  const {today,data} = useWorkspace();
  const [letter,open] = useState<Entity<"messages">>();
  const [read,mark] = useState<string[]>([]);
  const letters = data.messages.filter(m=>m.kind==="letter" && (!m.showOn || m.showOn<=iso(today)));
  return <>
    <h1>Letters</h1>
    {!letters.length && <EmptyState title="Your mailbox is quiet">Check back another day.</EmptyState>}
    {letters.map(m=><button key={m.id} className="entry letter" aria-haspopup="dialog"
      onClick={()=>{open(m);if(!read.includes(m.id)) mark([...read,m.id]);}}>
      {read.includes(m.id)?<MailOpen/>:<Mail/>}
      <span><strong>{m.title}</strong><span className="block meta">{m.showOn} · {read.includes(m.id)?"Read":"New"}</span></span>
    </button>)}
    <h2 className="section-title">Little reminders</h2>
    {data.messages.filter(m=>m.kind==="daily").map(m=><Card key={m.id}>{m.body}</Card>)}
    {letter && <Dialog title={letter.title} onClose={()=>open(undefined)}>
      <p className="leading-8">{letter.body}</p>
      <FloralCorner className="ml-auto w-24"/>
    </Dialog>}
  </>;
}
