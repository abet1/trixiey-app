"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { freshTimer, useWorkspace } from "@/client/workspace";
import { Button, Card, IconButton, Select, BottomSheet, Input, ConfirmationDialog } from "@/components/ui";
import { SubjectOptions } from "@/components/tasks";
import type { Mode } from "@/domain/repository";
import { subject } from "@/domain/planner";

const modes = {focus:"Focus",short:"Short break",long:"Long break"} as const;
const keys = Object.keys(modes) as Mode[];

export default function Focus() {
  const {timer,setTimer,settings,preferences,data,zone} = useWorkspace();
  const [editing,edit] = useState(false);
  const [reset,confirm] = useState<Mode>();
  const [now,setNow] = useState(()=>Date.now());
  useEffect(()=>{
    if (!timer.end) return;
    const id = setInterval(()=>setNow(Date.now()),200);
    return ()=>clearInterval(id);
  },[timer.end]);
  const left = timer.end ? Math.max(0,timer.end-now) : timer.left;
  const seconds = Math.ceil(left/1000);
  const started = !!timer.end || timer.left !== timer.total;
  const change = (mode:Mode) => setTimer(freshTimer(settings,mode,timer.subjectId));
  const history = [...data.sessions].sort((a,b)=>b.endedAt.localeCompare(a.endedAt));
  return <>
    <div className="row">
      <h1>Focus</h1>
      <IconButton label="Duration settings" aria-haspopup="dialog" onClick={()=>edit(true)}><SlidersHorizontal/></IconButton>
    </div>
    <div role="group" aria-label="Timer mode" className="tabs timer-modes">
      {keys.map(m=><button key={m} aria-pressed={timer.mode===m}
        onClick={()=>{if(m!==timer.mode) {if(started) confirm(m);else change(m);}}}>{modes[m]}</button>)}
    </div>
    <Card className="focus-card">
      <div className="clock">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="94" stroke="#fffaf3" fill="none" strokeWidth="9"/>
          <circle cx="100" cy="100" r="94" pathLength="1" strokeDasharray="1"
            strokeDashoffset={1-left/timer.total} strokeLinecap="round" transform="rotate(-90 100 100)"
            stroke={timer.mode==="focus"?"#9474b7":"#6a8556"} fill="none" strokeWidth="9"/>
        </svg>
        <p role="status" className="font-bold">{started&&!timer.end?"Paused":modes[timer.mode]}</p>
        <p role="timer" className="font-bold tabular-nums">
          {String(Math.floor(seconds/60)).padStart(2,"0")}:{String(seconds%60).padStart(2,"0")}
        </p>
      </div>
      <Select label="Study subject" value={timer.subjectId??""} disabled={started}
        onChange={e=>setTimer({...timer,subjectId:e.target.value||null})}><SubjectOptions/></Select>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={()=>{
          const stamp = Date.now();
          setNow(stamp);
          if (timer.end) {
            const start=timer.end-timer.left;
            if (stamp < timer.end && stamp>start) setTimer({...timer,end:null,left:timer.end-stamp,
              segments:[...timer.segments,[new Date(start).toISOString(),new Date(stamp).toISOString()]]});
          } else setTimer({...timer,end:stamp+timer.left});
        }}>
          {timer.end?<Pause size={18}/>:<Play size={18}/>}
          {timer.end?"Pause":started?"Resume":"Start"}
        </Button>
        <IconButton label="Reset timer" disabled={!started} aria-haspopup="dialog" onClick={()=>confirm(timer.mode)}><RotateCcw/></IconButton>
      </div>
      <p className="meta">Keeps running across tabs in Bloom. Reloading resets it.</p>
    </Card>
    <section>
      <h2 className="section-title mb-3">Session history</h2>
      {!history.length && <p>Completed sessions will appear here.</p>}
      {history.map(s=><div className="entry" key={s.id}>
        <span className={"dot "+(s.phase==="focus"?"lavender":"sage")}/>
        <span className="grow"><strong>{s.phase==="focus"?subject(data,s.subjectId)?.name||"Focus":modes[s.phase]}</strong>
          <span className="block meta">{new Date(s.endedAt).toLocaleString("en-US",{timeZone:zone,month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</span>
        </span>
        <strong>{s.activeMs/60000} min</strong>
      </div>)}
    </section>
    {reset && <ConfirmationDialog title="Reset timer?" confirmLabel="Reset" onClose={()=>confirm(undefined)}
      onConfirm={()=>{change(reset); confirm(undefined);}}>
      Discard this unfinished session and return to {modes[reset].toLowerCase()}?
    </ConfirmationDialog>}
    {editing && <BottomSheet title="Duration settings" onClose={()=>edit(false)}>
      <form className="stack" onSubmit={e=>{
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        const next = {...settings,focus:Number(fields.get("focus")),short:Number(fields.get("short")),
          long:Number(fields.get("long")),cycleLength:Number(fields.get("cycleLength"))};
        preferences(next);
        if (!started) setTimer(freshTimer(next,timer.mode,timer.subjectId));
        edit(false);
      }}>
        {keys.map(m=><Input key={m} required label={modes[m]+" (minutes)"} name={m} type="number" min={1} max={180} defaultValue={settings[m]}/>)}
        <Input label="Sessions before a long break" type="number" required min={1} max={12} name="cycleLength" defaultValue={settings.cycleLength}/>
        <p className="meta">Changes apply to new sessions.</p>
        <Button type="submit">Save durations</Button>
      </form>
    </BottomSheet>}
  </>;
}
