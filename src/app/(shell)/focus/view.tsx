"use client";

import Link from "next/link";
import {useEffect,useState,useSyncExternalStore} from "react";
import {Pause,Play,RotateCcw,SlidersHorizontal,Volume2,VolumeX,SkipForward,CloudCheck} from "lucide-react";
import {useWorkspace} from "@/client/workspace";
import {Button,IconButton,Select,BottomSheet,Input,ConfirmationDialog,Skeleton} from "@/components/ui";
import {FlowerHead} from "@/components/flowers";
import {SubjectOptions} from "@/components/tasks";
import type {Mode} from "@/domain/repository";
import {subject} from "@/domain/planner";
import {elapsed,validPlan} from "@/domain/timer";

const modes={focus:"Focus",short:"Short break",long:"Long break"};
const keys=Object.keys(modes) as Mode[];

function Dial() {
  const {timer,settings}=useWorkspace();
  const [now,setNow]=useState(()=>Date.now());
  const running=timer.status==="running";
  useEffect(()=>{
    const paint=()=>setNow(Date.now());
    paint();
    if (!running) return;
    const id=window.setInterval(paint,250);
    window.addEventListener("focus",paint);
    document.addEventListener("visibilitychange",paint);
    return ()=>{
      clearInterval(id);
      window.removeEventListener("focus",paint);
      document.removeEventListener("visibilitychange",paint);
    };
  },[timer,running]);
  const total=timer.run?.plan??settings[timer.mode]*60000;
  const used=elapsed(timer,now);
  const seconds=Math.ceil((total-used)/1000);
  const cycle=timer.run?.cycle??settings.cycleLength;
  const index=timer.run?.index??timer.completed%cycle+1;
  return <div className="clock">
    <svg viewBox="0 0 224 224" aria-hidden="true">
      <circle cx="112" cy="112" r="98" stroke="#fffaf3" fill="none" strokeWidth="8"/>
      <circle className="dial-ring" cx="112" cy="112" r="98" pathLength="1" strokeDasharray="1"
        strokeDashoffset={used/total} strokeLinecap="round" transform="rotate(-90 112 112)"
        stroke={timer.mode==="focus"?"#9777b7":"#6a8556"} fill="none" strokeWidth="8"/>
      <g transform="translate(112 14) scale(.55)"><FlowerHead species="Daisy"/></g>
      <g transform="translate(112 209)">
        <path d="M0 0 Q-30 5 -35 -11 Q-12 -13 0 0 M0 0 Q24 -20 34 -10 Q25 3 0 0" fill="#799457"/>
        <g transform="scale(.67)"><FlowerHead species={timer.mode==="focus"?"Sunflower":"Daisy"}/></g>
      </g>
    </svg>
    <p className="font-bold">{timer.status==="paused"?"Paused":modes[timer.mode]}</p>
    <p role="timer" className="font-bold tabular-nums">
      {String(Math.floor(seconds/60)).padStart(2,"0")}:{String(seconds%60).padStart(2,"0")}
    </p>
    <span className="text-meta font-bold">{timer.mode==="focus"?"Round "+index+" of "+cycle:"Take a breather"}</span>
  </div>;
}

function Durations({close}:{close:()=>void}) {
  const {repo,settings,focus,notify}=useWorkspace();
  const [busy,wait]=useState(false);
  const [error,fail]=useState("");
  return <BottomSheet protectDraft title="Duration settings" onClose={()=>{if (!busy) close();}}>
    <form className="stack" onSubmit={async e=>{
      e.preventDefault();
      if (busy) return;
      const fields=new FormData(e.currentTarget);
      const next={...settings,focus:Number(fields.get("focus")),short:Number(fields.get("short")),
        long:Number(fields.get("long")),cycleLength:Number(fields.get("cycleLength"))};
      if (!validPlan(next)) return fail("Use 1–180 whole minutes and 1–12 rounds.");
      wait(true);
      try {
        await repo.save("settings",next,settings);
        focus.announceSettings();
        notify("Timer settings saved");
        close();
      } catch {
        fail("Save unconfirmed. Check your connection or refresh to review settings.");
        wait(false);
      }
    }}>
      {keys.map(m=><Input key={m} required label={modes[m]+" (minutes)"} name={m} type="number" min={1} max={180} defaultValue={settings[m]}/>)}
      <Input label="Sessions before a long break" type="number" required min={1} max={12} name="cycleLength" defaultValue={settings.cycleLength}/>
      <p className="meta">New durations and cycles apply to future sessions.</p>
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>{busy?"Saving…":"Save durations"}</Button>
    </form>
  </BottomSheet>;
}

function duration(ms:number) {
  const total=Math.floor(ms/1000);
  const seconds=total%60;
  return [total>=60 && Math.floor(total/60)+" min",seconds && seconds+" sec"].filter(Boolean).join(" ")||"<1 sec";
}

function History() {
  const {data,zone,focus}=useWorkspace();
  const {book:{pending,conflicts},sync}=useSyncExternalStore(focus.subscribe,focus.snapshot,focus.snapshot);
  const [limit,more]=useState(8);
  const history=[...data.sessions,...pending.filter(p=>!data.sessions.some(s=>s.id===p.id))]
    .sort((a,b)=>b.endedAt.localeCompare(a.endedAt));
  return <section>
    <div className="row mb-2">
      <h2 className="section-title">Session history</h2>
      {!pending.length && history.length>0 && <span className="inline-flex gap-1 text-meta text-success"><CloudCheck size={18}/> Synced</span>}
    </div>
    {!!pending.length && <div className="soft">
      <div className="row"><p role="status">{pending.length} pending · {sync||"Saved here"}</p>
        <Button variant="quiet" onClick={focus.review}>Retry sync</Button></div>
      {!!conflicts.length && <p role="alert">A conflicting session needs review. Its local copy is kept here. Check its task and subject before clearing local data.</p>}
    </div>}
    {!history.length && <p className="meta">Your first study session will appear here.</p>}
    <ul className="divide-y divide-line">{history.slice(0,limit).map(s=>{
      const course=subject(data,s.subjectId);
      const task=data.tasks.find(t=>t.id===s.taskId);
      const queued=pending.some(p=>p.id===s.id);
      return <li className="entry" key={s.id}>
        <span className={"dot "+(s.phase==="focus"?"lavender":"sage")}/>
        <span className="grow">
          <strong>{s.phase==="focus"?task?.title??course?.name??"Focus":modes[s.phase]}</strong>
          <span className="block meta">{[task && course?.name,s.taskId && !task && "Archived task",
            s.outcome==="abandoned" && "Partial",queued && (conflicts.includes(s.id)?"Needs review":"Pending sync")].filter(Boolean).join(" · ")}</span>
          <span className="block meta">{new Date(s.endedAt).toLocaleString("en-US",{timeZone:zone,month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}</span>
        </span>
        <strong className="text-right text-meta">{duration(s.activeMs)}</strong>
      </li>;
    })}</ul>
    {limit<history.length && <Button variant="quiet" onClick={()=>more(limit+8)}>Show earlier sessions</Button>}
  </section>;
}

export default function Focus() {
  const {focus,timer,data}=useWorkspace();
  const {ready,problem,busy}=useSyncExternalStore(focus.subscribe,focus.snapshot,focus.snapshot);
  const [editing,edit]=useState(false);
  const [reset,confirm]=useState<{mode:Mode;revision:number}>();
  const active=!!timer.run;
  const running=timer.status==="running";
  const send=focus.send;
  const tasks=data.tasks.filter(t=>t.id===timer.taskId || (!t.completedAt &&
    (!timer.subjectId || !t.subjectId || t.subjectId===timer.subjectId)));
  return <>
    <div className="row">
      <h1>Focus</h1>
      <div className="flex">
        <IconButton label={timer.muted?"Enable completion sound":"Mute completion sound"} disabled={!ready || busy}
          onClick={()=>send({type:"mute"})}>{timer.muted?<VolumeX/>:<Volume2/>}</IconButton>
        <IconButton label="Duration settings" aria-haspopup="dialog" onClick={()=>edit(true)}><SlidersHorizontal/></IconButton>
      </div>
    </div>
    {problem && <div className="soft" role="alert">{problem} <Button variant="quiet" onClick={focus.retryNow}>Retry</Button></div>}
    {!ready && !problem && <Skeleton label="Restoring timer"/>}
    {ready && <>
      <div role="group" aria-label="Timer mode" className="tabs timer-modes">
        {keys.map(m=><button key={m} disabled={busy} aria-pressed={timer.mode===m}
          onClick={()=>{if(m!==timer.mode) {
            if(active) confirm({mode:m,revision:timer.revision});
            else send({type:"reset",mode:m});
          }}}>{modes[m]}</button>)}
      </div>
      <section className={"focus-card rounded-card p-4 "+(timer.mode==="focus"?"study":"rest")}>
        {timer.status==="completed" && <p role="status" className="font-bold">
          {timer.mode==="focus"?"Break complete. Ready when you are.":"Focus complete. Enjoy a little rest."}
        </p>}
        <Dial/>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button disabled={!!problem || busy} onClick={()=>send(running?{type:"pause"}:active?{type:"resume"}:{type:"start",id:crypto.randomUUID()})}>
            {running?<Pause size={18}/>:<Play size={18}/>}{running?"Pause":active?"Resume":"Start"}
          </Button>
          {timer.mode!=="focus" && <Button variant="quiet" disabled={busy} onClick={()=>send({type:"skip"})}><SkipForward size={16}/>Skip break</Button>}
          {active && <IconButton label="Reset timer" disabled={busy} aria-haspopup="dialog" onClick={()=>confirm({mode:timer.mode,revision:timer.revision})}><RotateCcw/></IconButton>}
        </div>
        {timer.mode==="focus" && <div className="focus-links">
          <Select label="Study subject" value={timer.subjectId??""} disabled={active || busy}
            onChange={e=>send({type:"select",subjectId:e.target.value||null,taskId:null})}>
            <SubjectOptions previous={timer.subjectId}/>
          </Select>
          <Select label="Task (optional)" value={timer.taskId??""} disabled={active || busy} onChange={e=>{
            const task=tasks.find(t=>t.id===e.target.value);
            send({type:"select",taskId:task?.id??null,subjectId:task?.subjectId??timer.subjectId});
          }}>
            <option value="">No task</option>
            {timer.taskId && !tasks.some(t=>t.id===timer.taskId) && <option value={timer.taskId}>Archived task</option>}
            {tasks.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        </div>}
      </section>
      <p className="meta text-center">{timer.muted?"Sound muted.":"Sound is on. iOS may silence it while Bloom is in the background."}</p>
      <Link href="/garden#activity" className="font-bold text-action underline">View study activity</Link>
      <History/>
    </>}
    {reset && <ConfirmationDialog title="Reset timer?" confirmLabel="Reset" onClose={()=>confirm(undefined)}
      onConfirm={()=>{send({type:"reset",mode:reset.mode},reset.revision);confirm(undefined);}}>
      {timer.mode==="focus"?"Keep your active study time as a partial session. This round won’t earn a flower.":"End this break now?"}
    </ConfirmationDialog>}
    {editing && <Durations close={()=>edit(false)}/>}
  </>;
}
