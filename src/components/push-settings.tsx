"use client";

import {useEffect,useRef,useState} from "react";
import {BellRing} from "lucide-react";
import {defaults,isQuiet,type PushChoices} from "@/domain/reminders";
import {useWorkspace} from "@/client/workspace";
import {Button,Checkbox,Input} from "./ui";
import {InstallationGuide} from "./app-runtime";

type Access={configured:boolean;unlocked?:boolean;enabled?:boolean;publicKey?:string;choices?:PushChoices};
type Capability="checking"|"install"|"unsupported"|NotificationPermission;
function capability():Capability {
  const phone=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  const installed=matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & {standalone?:boolean}).standalone;
  if(phone && !installed) return "install";
  if(!isSecureContext || !("serviceWorker" in navigator) || !("Notification" in window) ||
     !("PushManager" in window)) return "unsupported";
  return Notification.permission;
}

const errors:Record<string,string>={
  INVALID_KEY:"Check the notification key and try again.",
  UNAUTHORIZED:"Unlock notifications again on this device.",
  WAIT_ONE_MINUTE:"Wait one minute between tests.",
  QUIET:"Quiet hours are on. Try again later.",
  EXPIRED:"This subscription expired. Disable it, then enable again.",
  INVALID_INPUT:"Check your settings and browser subscription.",
  DENIED:"Permission wasn’t granted. In-app reminders are still available.",
  NOT_READY:"Offline recovery isn’t ready yet. Open the installed production app online first.",
  FAILED:"Delivery was not confirmed. Check your connection and notification setup.",
};
async function api(path:string,method="GET",data?:unknown) {
  const response=await fetch("/api/v1/"+path,{method,credentials:"same-origin",cache:"no-store",
    headers:{"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error);
  return result;
}

const switches=[
  ["daily","Daily academic summary"],["exams","Examination reminders"],
  ["assignments","Assignment deadlines"],["classes","Upcoming classes"],
  ["encourage","A little encouragement"],
] as const;

export function PushSettings() {
  const {zone,clock}=useWorkspace();
  const [access,setAccess]=useState<Access>();
  const [p,change]=useState(defaults);
  const [permission,setPermission]=useState<Capability>("checking");
  const [active,setActive]=useState(false);
  const [busy,wait]=useState(false);
  const [problem,fail]=useState("");
  const [notice,tell]=useState("");
  const [attempt,retry]=useState(0);
  const testId=useRef<string|null>(null);

  useEffect(()=>{
    let alive=true;
    async function inspect() {
      if(document.hidden) return;
      const state=capability();
      setPermission(state);
      if(state!=="granted") return setActive(false);
      try {
        const reg=await navigator.serviceWorker.getRegistration();
        const sub=await reg?.pushManager.getSubscription();
        if(alive) setActive(!!sub);
      } catch {if(alive) setActive(false);}
    }
    void inspect();
    document.addEventListener("visibilitychange",inspect);
    api("notifications").then((result:Access)=>{
      if(!alive) return;
      setAccess(result);
      if(result.choices) change(result.choices);
    }).catch(()=>{if(alive) fail("Couldn’t check notification settings. Reconnect and retry.");});
    return ()=>{alive=false;document.removeEventListener("visibilitychange",inspect);};
  },[attempt]);

  async function perform(action:()=>Promise<void>) {
    if(busy) return;
    wait(true);
    fail("");
    tell("");
    try {await action();}
    catch(error) {
      const code=error instanceof Error?error.message:"";
      if(code==="UNAUTHORIZED") setAccess({configured:true});
      if(code==="EXPIRED") setActive(false);
      if(["WAIT_ONE_MINUTE","QUIET","FAILED","DUPLICATE","EXPIRED"].includes(code)) testId.current=null;
      fail(errors[code]??"Couldn’t confirm the change. Check your connection, permission and browser settings.");
    } finally {wait(false);}
  }
  async function enable() {
    // Request synchronously from the button gesture, before any network or worker await.
    const result=Notification.permission==="default"?await Notification.requestPermission():Notification.permission;
    setPermission(result);
    if(result!=="granted") throw new Error("DENIED");
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg?.active) throw new Error("NOT_READY");
    const key=access!.publicKey!.replaceAll("-","+").replaceAll("_","/");
    const bytes=Uint8Array.from(atob(key),char=>char.charCodeAt(0));
    const existing=await reg.pushManager.getSubscription();
    const sub=existing ?? await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
    try {
      setAccess(await api("push/subscriptions","POST",{subscription:sub.toJSON(),choices:p}));
    } catch(error) {
      if(!existing) setActive(!await sub.unsubscribe().catch(()=>false));
      throw error;
    }
    setActive(true);
    tell("Reminders saved for this device.");
  }
  async function disable() {
    // Stop local delivery even when the server needs a retry.
    const reg=await navigator.serviceWorker?.getRegistration();
    const sub=await reg?.pushManager?.getSubscription();
    if(sub) await sub.unsubscribe();
    setActive(false);
    await api("push/subscriptions","DELETE");
    testId.current=null;
    setAccess({configured:true});
    tell("Notifications disabled on this device.");
  }
  const enabled=active && access?.enabled;
  const blocked=permission==="install" || permission==="unsupported" || permission==="denied";
  const invalid=p.quiet && (!p.from || !p.until || p.from===p.until);
  return <section className="stack">
    <div className="soft">
      <h2 className="section-title flex items-center gap-2"><BellRing size={20} aria-hidden/>Device alerts</h2>
      <p className="mt-2">{permission==="install"?"On iPhone, install Bloom and open its Home Screen icon first.":
        permission==="unsupported"?"This browser can’t receive Web Push. You can still check reminders here.":
        permission==="denied"?"Notifications are blocked. Allow Bloom in your device or browser notification settings.":
        enabled?"On for this device":permission==="checking"?"Checking this device…":
        active?"A browser subscription exists. Unlock alerts to check its settings.":"Off for this device"}</p>
      {permission==="install" && <InstallationGuide/>}
      {access && !access.configured && <p className="meta mt-2">Push hasn’t been set up yet. In-app reminders still work.</p>}
    </div>
    {access?.configured && !access.unlocked && !blocked && <form className="stack" onSubmit={event=>{
      event.preventDefault();
      const form=event.currentTarget;
      const key=String(new FormData(form).get("key")??"").trim();
      form.reset();
      void perform(async()=>{
        setAccess(await api("notifications","POST",{key}));
        tell("Unlocked. Choose your reminders, then tap Enable notifications.");
      });
    }}>
      <p>Only alerts need a notification access key. Unlocking won’t request permission.</p>
      <Input label="Notification access key" name="key" type="password" required autoComplete="off" maxLength={128}/>
      <Button type="submit" disabled={busy}>Unlock alerts</Button>
    </form>}
    <fieldset className="min-w-0" disabled={busy || !access?.unlocked}>
      <legend className="font-extrabold">What to send</legend>
      {switches.map(([key,label])=><Checkbox key={key} label={label} checked={p[key]}
        onChange={e=>change({...p,[key]:e.target.checked})}/>)}
      <p className="meta">Advance alerts for timed items and classes need the optional scheduler. Delivery times can vary.</p>
      <Checkbox label="Quiet hours" checked={p.quiet} onChange={e=>change({...p,quiet:e.target.checked})}/>
      {p.quiet && <>
        <div className="pair">
          <Input label="Quiet from" type="time" value={p.from} onChange={e=>e.target.value && change({...p,from:e.target.value})}/>
          <Input label="Until" type="time" value={p.until} onChange={e=>e.target.value && change({...p,until:e.target.value})}/>
        </div>
        <p className="meta mt-2">{zone}{isQuiet(clock,p)?" · Quiet now":""}</p>
        {invalid && <p role="alert">Choose different start and end times.</p>}
      </>}
      <Checkbox label="Show details on the lock screen" checked={p.detailed} onChange={e=>change({...p,detailed:e.target.checked})}/>
      <p className="meta">{p.detailed?"Titles, subject names, times and counts may be visible to others.":"Alerts hide names, deadlines and study details."}</p>
    </fieldset>
    {access?.unlocked && !blocked && <>
      <p>Enabling lets Bloom send reminders to this browser. You can turn them off here anytime.</p>
      <Button disabled={busy || invalid} onClick={()=>perform(enable)}>{enabled?"Save reminders":"Enable notifications"}</Button>
      {enabled && <Button variant="quiet" disabled={busy} onClick={()=>perform(async()=>{
        testId.current??=crypto.randomUUID();
        await api("push/test","POST",{requestId:testId.current});
        testId.current=null;
        tell("Test accepted by the push service. Check this device.");
      })}>Send test notification</Button>}
    </>}
    {(access?.enabled || active) && <Button variant="quiet" disabled={busy} onClick={()=>perform(disable)}>Disable notifications</Button>}
    {problem && <p role="alert" className="text-error">{problem}</p>}
    {!access && problem && <Button onClick={()=>{fail("");retry(attempt+1);}}>Retry</Button>}
    <p role="status">{busy?"Working…":notice}</p>
  </section>;
}
