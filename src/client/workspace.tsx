"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { civilDay } from "@/domain/days";
import type { AcademicRepository, Mode, Preferences, Snapshot } from "@/domain/repository";
import type { RemoteRepository } from "./repository";

type Timer = {mode: Mode; subjectId: string | null; end: number | null; left: number; total: number; segments:[string,string][]};
type Workspace = {
  data: Snapshot; repo: AcademicRepository; settings: Snapshot["settings"][number];
  preferences: (changes: Partial<Preferences>) => void;
  today: number; day: number; select: (value: number) => void; zone: string; clock: string;
  notify: (message: string) => void; commit: (action: Promise<unknown>, message?: string) => void;
  timer: Timer; setTimer: (timer: Timer) => void;
};
const Context = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing workspace");
  return value;
}

export function freshTimer(settings: Preferences, mode: Mode, subjectId: string | null): Timer {
  const total = settings[mode]*60000;
  return {mode,subjectId,total,left:total,end:null,segments:[]};
}

export function WorkspaceProvider({repo, zone, notify, children}: {
  repo: RemoteRepository; zone: string; notify: Workspace["notify"]; children: ReactNode;
}) {
  const data = useSyncExternalStore(repo.subscribe,repo.snapshot,repo.snapshot);
  const settings = data.settings[0];
  const [now,setNow] = useState(() => new Date());
  const [selected,setSelected] = useState<number>();
  const [timer,setTimer] = useState(() => freshTimer(settings,"focus",null));
  const today = civilDay(now,zone);
  const clock = new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit"}).format(now);
  function commit(action: Promise<unknown>, message?: string) {
    action.then(() => {if (message) notify(message);}).catch(() => notify("Save unconfirmed. Refresh and check the item before trying again."));
  }
  function preferences(changes: Partial<Preferences>) {
    commit(repo.save("settings",{...settings,...changes},settings),changes.nickname ? "Nickname updated" : undefined);
  }
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick,15000);
    document.addEventListener("visibilitychange",tick);
    return () => {clearInterval(id);document.removeEventListener("visibilitychange",tick);};
  },[]);
  useEffect(() => {
    if (!timer.end) return;
    const end = timer.end;
    let finished = false;
    const tick = () => {
      if (finished || Date.now() < end) return;
      finished = true;
      const count = repo.snapshot().sessions.filter(s => s.phase === "focus").length + 1;
      const next = timer.mode !== "focus" ? "focus" : count % settings.cycleLength ? "short" : "long";
      setTimer(freshTimer(settings,next,timer.subjectId));
      const endedAt=new Date(end).toISOString();
      void repo.save("sessions",{phase:timer.mode, subjectId:timer.subjectId,endedAt,activeMs:timer.total,
        segments:[...timer.segments,[new Date(end-timer.left).toISOString(),endedAt]]})
        .then(() => notify(timer.mode === "focus" ? "A new flower bloomed!" : "Break complete"))
        .catch(() => notify("Couldn’t record this session."));
    };
    const id = setInterval(tick,250);
    document.addEventListener("visibilitychange",tick);
    return () => {clearInterval(id); document.removeEventListener("visibilitychange",tick);};
  },[timer,settings,repo,notify]);
  return <Context.Provider value={{data,repo,settings,preferences,zone,clock,today,day:selected ?? today,
    select:value => setSelected(value === today ? undefined : value),notify,commit,timer,setTimer}}>
    {children}
  </Context.Provider>;
}
