"use client";

import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {Share,Smartphone,WifiOff} from "lucide-react";

type State="checking"|"ready"|"update"|"unavailable"|"development";
const AppContext=createContext({standalone:false,online:true,state:"checking" as State});

export function AppRuntime({children}:{children:ReactNode}) {
  const [standalone,installed]=useState(false);
  const [online,connected]=useState(true);
  const [state,status]=useState<State>("checking");

  useEffect(()=>{
    const mode=window.matchMedia("(display-mode: standalone)");
    const detect=()=>installed(mode.matches || (navigator as Navigator & {standalone?:boolean}).standalone===true);
    const connection=()=>connected(navigator.onLine);
    detect();
    connection();
    mode.addEventListener("change",detect);
    window.addEventListener("online",connection);
    window.addEventListener("offline",connection);
    return ()=>{
      mode.removeEventListener("change",detect);
      window.removeEventListener("online",connection);
      window.removeEventListener("offline",connection);
    };
  },[]);

  useEffect(()=>{
    const viewport=window.visualViewport;
    if (!viewport) return;
    const root=document.documentElement;
    function resize(event?:Event) {
      if (!viewport) return;
      const editing=document.activeElement?.matches("input,textarea,select");
      const keyboard=editing && viewport.scale===1 && window.innerHeight-viewport.height>100;
      root.toggleAttribute("data-keyboard",!!keyboard);
      root.style.setProperty("--visible-height",viewport.height+"px");
      root.style.setProperty("--visible-top",viewport.offsetTop+"px");
      if (keyboard && event?.type!=="scroll" && document.activeElement instanceof HTMLElement) {
        const rect=document.activeElement.getBoundingClientRect();
        if (rect.bottom>viewport.offsetTop+viewport.height-16 || rect.top<viewport.offsetTop+12)
          document.activeElement.scrollIntoView({block:"center",behavior:"instant"});
      }
    }
    resize();
    viewport.addEventListener("resize",resize);
    viewport.addEventListener("scroll",resize);
    document.addEventListener("focusin",resize);
    document.addEventListener("focusout",resize);
    return ()=>{
      viewport.removeEventListener("resize",resize);
      viewport.removeEventListener("scroll",resize);
      document.removeEventListener("focusin",resize);
      document.removeEventListener("focusout",resize);
    };
  },[]);

  useEffect(()=>{
    const events=new AbortController();
    const {signal}=events;
    async function setup() {
      if (process.env.NODE_ENV!=="production") return status("development");
      if (!window.isSecureContext || !("serviceWorker" in navigator)) return status("unavailable");
      const worker=navigator.serviceWorker;
      const registration=await worker.register("/sw.js",{scope:"/",updateViaCache:"none"});
      if (signal.aborted) return;
      const inspect=()=>{
        if (registration.waiting && registration.active) status("update");
        else if (registration.active) status("ready");
        else if (!registration.installing) status("unavailable");
      };
      const watch=()=>{
        registration.installing?.addEventListener("statechange",inspect,{signal});
        inspect();
      };
      registration.addEventListener("updatefound",watch,{signal});
      worker.addEventListener("controllerchange",inspect,{signal});
      watch();
      let checked=Date.now();
      function check() {
        if (document.hidden || !navigator.onLine || Date.now()-checked<3600000) return;
        checked=Date.now();
        void registration.update().catch(()=>{/* Keep the current worker on network failure. */});
      }
      document.addEventListener("visibilitychange",check,{signal});
      window.addEventListener("online",check,{signal});
    }
    setup().catch(()=>{if(!signal.aborted) status("unavailable");});
    return ()=>events.abort();
  },[]);

  return <AppContext.Provider value={{standalone,online,state}}>
    {(!online || state==="update") && <div role="status" className="connection-notice">
      {!online ? <><WifiOff size={17} aria-hidden/>Offline · Planner changes need a connection.</> :
        "Bloom update ready. Finish edits, then close all Bloom windows and reopen."}
    </div>}
    {children}
  </AppContext.Provider>;
}

export function InstallationGuide() {
  const {online,standalone,state}=useContext(AppContext);
  return <section className="install-guide">
    <p className="meta" role="status">{online?"Online":"Offline"} · {standalone?"Standalone app":"Browser"}
      {state==="ready"?" · Offline recovery ready":state==="unavailable"?" · Offline recovery unavailable":
        state==="development"?" · Development preview":state==="update"?" · Update ready":""}</p>
    <details onToggle={event=>{
      if (event.currentTarget.open) event.currentTarget.scrollIntoView({block:"start"});
    }}>
      <summary><Smartphone size={18} aria-hidden/>{standalone?"Home Screen help":"Install on iPhone"}</summary>
      <div className="grid gap-3 pb-3">
        {standalone ? <p>You’re using Bloom from the Home Screen. Use this icon for future focus sessions.</p> :
          <ol className="grid list-decimal gap-2 pl-5">
            <li>Open Bloom in Safari. Finish and sync any active timer in Safari.</li>
            <li>Tap Share <Share className="inline" size={16} aria-hidden/> in the toolbar or More menu. Choose <strong>Add to Home Screen</strong>. If missing, try Edit Actions.</li>
            <li>Turn on <strong>Open as Web App</strong> if shown. Tap Add, then launch Bloom from its flower icon while online.</li>
          </ol>}
        <p>Safari and the installed app have separate local timers. Use the same icon until your sessions sync.</p>
        <p>Open Bloom online until offline recovery is ready. Offline, a saved countdown can remain visible on this device. Reconnect to edit or sync. A locked iPhone may silence the timer.</p>
      </div>
    </details>
  </section>;
}
