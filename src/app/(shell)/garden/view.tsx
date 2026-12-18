"use client";

import {useMemo} from "react";
import {useWorkspace} from "@/client/workspace";
import {flowersFor} from "@/domain/study";
import {GardenPlot} from "@/components/garden-plot";

export default function Garden() {
  const {data,settings}=useWorkspace();
  const flowers=useMemo(()=>flowersFor(data.sessions),[data.sessions]);
  return <div className="stack mx-auto w-full max-w-2xl text-center">
    <header>
      <h1>My Little Garden</h1>
      <p className="mt-1 wrap-anywhere">A sunny little spot for you, {settings.nickname}.</p>
    </header>
    <GardenPlot flowers={flowers}/>
    <p className="font-bold text-success">Your flowers stay, even on the days you rest.</p>
  </div>;
}
