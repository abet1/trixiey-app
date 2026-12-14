"use client";

import { useState } from "react";
import { Flower, Mascot } from "@/components/flowers";
import { Card, Dialog } from "@/components/ui";
import { useWorkspace } from "@/components/shell";

const flowers = [
  ["Daisy", "A fresh start", "bg-vanilla"],
  ["Sunflower", "A little sunshine", "bg-peach"],
  ["Tulip", "A moment of kindness", "bg-petal"],
  ["Chamomile", "A well-earned rest", "bg-lavender"],
  ["Wildflower", "Room to grow", "bg-sage"],
] as const;

export default function Garden() {
  const { nickname } = useWorkspace();
  const [picked, pick] = useState<typeof flowers[number]>();
  return <>
    <h1>My little garden</h1>
    <Card className="flex flex-wrap items-center justify-center gap-5 bg-vanilla">
      <Mascot className="w-28"/>
      <div><h2 className="section-title">Take your time, {nickname}.</h2>
        <p className="mt-2">Your first flower has room to grow.</p></div>
    </Card>
    <section>
      <h2 className="section-title mb-4">Flower guide</h2>
      <div className="flower-grid">
        {flowers.map(entry => <button className={entry[2]} key={entry[0]} onClick={() => pick(entry)} aria-haspopup="dialog">
          <Flower className="w-16" species={entry[0]}/>{entry[0]}
        </button>)}
      </div>
    </section>
    {picked && <Dialog title={picked[0]} onClose={() => pick(undefined)}>
      <Card className={picked[2]}><Flower className="mx-auto w-36" species={picked[0]}/></Card>
      <p className="mt-4 text-center font-bold">{picked[1]}</p>
    </Dialog>}
  </>;
}
