"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Flower } from "@/components/flowers";
import { Button, Card, IconButton } from "@/components/ui";

const lengthMs = 25 * 60 * 1000;

export default function Focus() {
  const [remaining, setRemaining] = useState(lengthMs);
  const [end, setEnd] = useState<number>();
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      const ms = Math.max(0, end - Date.now());
      setRemaining(ms);
      if (ms === 0) setEnd(undefined);
    }, 250);
    return () => clearInterval(id);
  }, [end]);
  const seconds = Math.ceil(remaining / 1000);
  return <>
    <h1>Focus</h1>
    <Card className="focus-card">
      <Flower species="Chamomile" className="w-20"/>
      <p className="font-bold" role="status">{remaining === 0 ? "Time to stretch!" : end ? "Focus time" : remaining < lengthMs ? "Paused" : "One thing at a time."}</p>
      <p role="timer" className="text-6xl font-bold tabular-nums">
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={() => {
          if (end) {
            setRemaining(Math.max(0, end - Date.now()));
            setEnd(undefined);
          } else {
            setRemaining(remaining || lengthMs);
            setEnd(Date.now() + (remaining || lengthMs));
          }
        }}>
          {end ? <Pause size={18} aria-hidden/> : <Play size={18} aria-hidden/>}
          {end ? "Pause" : remaining && remaining < lengthMs ? "Resume" : "Start"}
        </Button>
        <IconButton label="Reset timer" onClick={() => {setEnd(undefined); setRemaining(lengthMs);}}><RotateCcw/></IconButton>
      </div>
      <p className="text-meta text-muted">Preview timer resets when you leave Focus.</p>
    </Card>
  </>;
}
