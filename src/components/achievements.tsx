"use client";

import {useState} from "react";
import {Award,Check,CheckCheck,ChevronRight,Sprout} from "lucide-react";
import {studyDuration,type Report} from "@/domain/study";
import {Dialog} from "./ui";
import {Flower} from "./flowers";

type Badge=Report["badges"][number];
function Art({badge}:{badge:Badge}) {
  const {art}=badge;
  if (art==="Award") return <Award/>;
  if (art==="Check") return <CheckCheck/>;
  if (art==="Sprout") return <Sprout/>;
  return <Flower species={art}/>;
}
function progress(badge:Badge) {
  const time=badge.unit==="time";
  const goal=time?studyDuration(badge.goal):badge.goal+" "+(badge.goal===1?"session":badge.unit);
  if (badge.earned) return goal;
  return (time?studyDuration(badge.value):badge.value)+" of "+goal;
}
export function Achievements({badges}:{badges:Report["badges"]}) {
  const [open,pick]=useState<string>();
  const selected=badges.find(b=>b.name===open);
  return <section aria-labelledby="badges">
    <div className="row mb-3">
      <h2 id="badges" className="section-title">Achievements</h2>
      <span className="meta">{badges.filter(b=>b.earned).length} of {badges.length} earned</span>
    </div>
    <ul className="badge-list">{badges.map(b=><li key={b.name}>
      <button onClick={()=>pick(b.name)} aria-haspopup="dialog">
        <span className="badge-art" aria-hidden><Art badge={b}/></span>
        <span className="min-w-0 grow text-left">
          <strong>{b.name}</strong>
          <span className="meta block">{b.earned?"Earned · ":""}{progress(b)}</span>
          {!b.earned && <span className="badge-track" aria-hidden><span style={{width:b.value/b.goal*100+"%"}}/></span>}
        </span>
        {b.earned?<Check className="text-success" size={21}/>:<ChevronRight className="text-muted" size={18}/>}
      </button>
    </li>)}</ul>
    {selected && <Dialog title={selected.name} onClose={()=>pick(undefined)}>
      <div className="grid justify-items-center gap-4 pb-2 text-center">
        <div className="badge-art large"><Art badge={selected}/></div>
        <strong>{selected.earned?"Earned":"In progress"} · {progress(selected)}</strong>
        <p>{selected.note}</p>
      </div>
    </Dialog>}
  </section>;
}
