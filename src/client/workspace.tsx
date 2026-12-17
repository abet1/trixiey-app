"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {localClock} from "@/domain/greeting";
import { civilDay } from "@/domain/days";
import type { AcademicRepository, Preferences, Snapshot } from "@/domain/repository";
import type { RemoteRepository } from "./repository";

import { FocusController } from "./focus-controller";
type Workspace = {
  data: Snapshot; repo: AcademicRepository; settings: Snapshot["settings"][number];
  preferences: (changes: Partial<Preferences>) => void;
  today: number; day: number; select: (value: number) => void; zone: string; clock: string;
  notify: (message: string) => void; commit: (action: Promise<unknown>, message?: string) => void;
  focus:FocusController; timer:ReturnType<FocusController["snapshot"]>["book"]["timer"];
};
const Context = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing workspace");
  return value;
}

export function WorkspaceProvider({repo, zone, notify, children}: {
  repo: RemoteRepository; zone: string; notify: Workspace["notify"]; children: ReactNode;
}) {
  const data = useSyncExternalStore(repo.subscribe,repo.snapshot,repo.snapshot);
  const settings = data.settings[0];
  const [now,setNow] = useState(() => new Date());
  const [selected,setSelected] = useState<number>();
  const [focus]=useState(()=>new FocusController(repo,notify));
  const {book:{timer}}=useSyncExternalStore(focus.subscribe,focus.snapshot,focus.snapshot);
  useEffect(focus.start,[focus]);
  const today = civilDay(now,zone);
  const clock=localClock(now,zone);
  const loadedDay=useRef(today);
  const refreshing=useRef(false);
  useEffect(()=>{
    if (loadedDay.current===today || refreshing.current || document.hidden) return;
    refreshing.current=true;
    repo.refresh().then(()=>{loadedDay.current=today;})
      .catch(()=>{/* Retry on the next clock tick or return to the app. */})
      .finally(()=>{refreshing.current=false;});
  },[repo,today,now]);
  function commit(action: Promise<unknown>, message?: string) {
    action.then(() => {if (message) notify(message);}).catch(error => notify(error?.message==="OFFLINE"?"Offline. Reconnect to save this change.":"Save unconfirmed. Refresh and check the item before trying again."));
  }
  function preferences(changes: Partial<Preferences>) {
    commit(repo.save("settings",{...settings,...changes},settings));
  }
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick,15000);
    document.addEventListener("visibilitychange",tick);
    return () => {clearInterval(id);document.removeEventListener("visibilitychange",tick);};
  },[]);
  return <Context.Provider value={{data,repo,settings,preferences,zone,clock,today,day:selected ?? today,
    select:value => setSelected(value === today ? undefined : value),notify,commit,timer,focus}}>
    <div className="contents" data-motion={settings.decorativeMotion?"on":"off"}>{children}</div>
  </Context.Provider>;
}
