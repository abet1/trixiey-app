"use client";

import { useWorkspace } from "@/client/workspace";
import { Daisies } from "@/components/daisies";
import { Card } from "@/components/ui";

export default function About() {
  const {data,settings} = useWorkspace();
  return <>
    <h1>About Bloom</h1>
    <div className="grid justify-items-center"><Daisies/><p>A little space to grow.</p></div>
    {data.messages.filter(m=>m.kind==="dedication").map(m=><Card key={m.id} className="bg-vanilla">
      <h2 className="section-title mb-2">{m.title}, {settings.nickname}</h2><p>{m.body}</p>
    </Card>)}
    <p className="meta">Interactive prototype with fictional BS Psychology subjects, letters and activity. Nothing is synced. Reload to restore the examples. Please use fictional details only.</p>
  </>;
}
