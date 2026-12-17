"use client";

import {useState} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import Link from "next/link";
import {useWorkspace} from "@/client/workspace";
import {subject} from "@/domain/planner";
import {plotSize,type Bloom} from "@/domain/study";
import {FlowerHead} from "./flowers";
import {IconButton} from "./ui";

// Each slot has a head position, a root position, a tilt and a scale.
const slots=[
  [200,69,166,-5,1.12],[124,84,161,9,.97],[276,86,164,-8,.94],
  [53,99,170,-12,.88],[346,96,173,10,1],[161,129,193,-9,.85],
  [244,127,194,8,.84],[87,142,198,7,.91],[314,144,198,-8,.87],[200,157,209,3,.72],
];

function Stem({flower,index}:{flower:Bloom;index:number}) {
  const [x,y,root,tilt,scale]=slots[index];
  const height=root-y;
  return <g transform={`translate(${x} ${root})`} data-bloom={flower.id}>
    <ellipse rx="23" ry="4" fill="#627d43" opacity=".24"/>
    <g className="garden-stem" style={{animationDelay:(index*.11)+"s"}}>
      <path d={`M0 0 Q${-tilt} ${-height/2} 0 ${-height}`} stroke="#487043" strokeWidth="4" fill="none"/>
      <g transform={`translate(${-tilt*.36} -5) scale(${scale})`}>
        <path d="M1 0Q-31 -3 -33 -29Q-5 -27 1 0" fill="#57834c"/>
        <path d="M0 -8Q1 -36 30 -38Q30 -16 0 -8" fill="#78a253"/>
        <path d="M0 -1L-23 -20M1 -9L20 -29" stroke="#a8c27a" strokeWidth="1.8"/>
      </g>
      <g transform={`translate(0 ${-height}) rotate(${tilt}) scale(${scale})`}>
        <FlowerHead species={flower.species}/>
      </g>
    </g>
  </g>;
}

function Landscape({flowers}:{flowers:Bloom[]}) {
  return <svg viewBox="0 0 400 214" aria-hidden="true" className="garden-scene" strokeLinecap="round">
    <rect width="400" height="214" fill="#f9edc6"/>
    <circle cx="319" cy="40" r="24" fill="#f8c64c"/>
    {Array.from({length:12},(_,i)=><path key={i} d="M319 8v-5" transform={"rotate("+i*30+" 319 40)"} stroke="#eca740" strokeWidth="2.5"/>)}
    <path fill="#fffaf0" d="M16 51Q16 40 31 39C29 11 66 8 74 30Q94 24 96 42Q110 41 111 51Z M254 61Q254 54 268 53C268 35 295 35 298 49Q316 44 322 61Z"/>
    <path d="M130 26q6 -2 10 5q3 -8 10 -8M157 17q4 0 7 4q3 -6 8 -5" fill="none" stroke="#9d8050" strokeWidth="2"/>
    <path d="M0 77Q70 42 164 92T400 58V214H0Z" fill="#d7dfa0"/>
    <path d="M0 105Q134 54 235 100T400 78V214H0Z" fill="#adca89"/>
    <g stroke="#ddb779" fill="#f6d99b" strokeWidth="1.2">
      <path d="M0 98H400V107H0ZM0 121H400V130H0Z"/>
      {Array.from({length:13},(_,i)=><path key={i} transform={`translate(${i*33} ${Math.abs(6-i)*.8})`}
        d="M-6 144V85L0 79L6 85V144Z"/>)}
    </g>
    <path d="M0 117Q14 105 29 123Q43 111 62 131Q73 122 90 133Q199 109 315 132Q325 113 349 121Q378 95 400 112V214H0Z" fill="#8cb468"/>
    <path d="M0 140C99 117 217 151 400 127V214H0Z" fill="#c6d98a"/>
    <path d="M0 172Q120 142 239 166T400 147V214H0Z" fill="#b5ce7c"/>
    {flowers.map((flower,i)=><Stem flower={flower} index={i} key={flower.id}/>)}
    {!flowers.length && <g transform="translate(200 158)">
      <ellipse rx="38" ry="7" fill="#93ad63"/>
      <path d="M0 0Q7 -32 -4 -57" stroke="#55783e" fill="none" strokeWidth="4"/>
      <path d="M-2 -49Q-34 -43 -40 -78Q-6 -75 -2 -49" fill="#71984e"/>
      <path d="M1 -30Q4 -63 41 -60Q37 -29 1 -30" fill="#56834c"/>
    </g>}
    {Array.from({length:16},(_,i)=><g key={i} transform={`translate(${i*27-3} ${211-i*19%23}) scale(${.65+i%3*.2})`}>
      <path d="M0 0Q-11 -4 -13 -13Q-6 -12 0 0Q1 -16 10 -18Q9 -3 0 0" fill={i%2?"#93b762":"#789f51"}/>
    </g>)}
    <g transform="translate(244 40) rotate(-15)">
      <path d="M-11 3Q-25 13 -35 5" stroke="#8c743f" strokeWidth="1.5" strokeDasharray="2 4" fill="none"/>
      <ellipse cx="-4" cy="-8" rx="5" ry="6" fill="#fff" transform="rotate(-23)"/>
      <ellipse cx="2" cy="-8" rx="4" ry="6" fill="#fff"/>
      <ellipse rx="10" ry="7" fill="#ffbe36"/>
      <path d="M-4 -5Q-1 0 -4 5M1 -6Q4 0 1 6" fill="none" stroke="#714e30" strokeWidth="3"/>
      <circle cx="7" cy="-1" r="1.5" fill="#513e29"/>
    </g>
  </svg>;
}

export function GardenPlot({flowers}:{flowers:Bloom[]}) {
  const {data,zone}=useWorkspace();
  const [page,setPage]=useState<number>();
  const last=Math.max(0,Math.ceil(flowers.length/plotSize)-1);
  const current=Math.min(page??last,last);
  const plot=flowers.slice(current*plotSize,(current+1)*plotSize);
  return <section aria-label="Flower garden" className="garden-plot">
    <Landscape flowers={plot}/>
    {!plot.length ? <div className="p-4 text-center">
      <p>Your first daisy grows after one full focus session.</p>
      <Link href="/focus" className="button primary mt-3">Start focus</Link>
    </div> : <div className="px-4 py-1">
      {last>0 && <div className="row">
        <IconButton label="Previous plot" disabled={!current} onClick={()=>setPage(current-1)}><ChevronLeft/></IconButton>
        <strong aria-live="polite">Plot {current+1} of {last+1}</strong>
        <IconButton label="Next plot" disabled={current===last} onClick={()=>setPage(current+1)}><ChevronRight/></IconButton>
      </div>}
      <details>
        <summary className="cursor-pointer py-3 font-bold">Flower journal · {plot.length===1?"#"+plot[0].ordinal:plot[0].ordinal+"–"+plot[plot.length-1].ordinal}</summary>
        <ol className="divide-y divide-line pb-2 text-meta">{plot.map(f=><li key={f.id} className="row py-2">
          <span><strong>#{f.ordinal} {f.species}</strong> · {subject(data,f.subjectId)?.name??"Unassigned"}</span>
          <time dateTime={f.endedAt}>{new Date(f.endedAt).toLocaleString("en-US",{timeZone:zone,dateStyle:"medium",timeStyle:"short"})}</time>
        </li>)}</ol>
      </details>
    </div>}
  </section>;
}
