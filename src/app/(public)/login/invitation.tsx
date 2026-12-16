"use client";
import {useEffect,useState} from "react";
import {Button} from "@/components/ui";

export function Invitation({enabled}:{enabled:boolean}) {
  const [invite,setInvite]=useState("");
  const [status,setStatus]=useState<"ready"|"opening"|"failed">("ready");
  useEffect(()=>{
    const read=()=>{
      const token=new URLSearchParams(window.location.hash.slice(1)).get("invite");
      if (!token) return;
      window.history.replaceState(null,"","/login");
      setInvite(token);
      setStatus("ready");
    };
    read();
    window.addEventListener("hashchange",read);
    return ()=>window.removeEventListener("hashchange",read);
  },[]);
  if (!enabled) return <p>Private access is still being set up.</p>;
  if (!invite) return <p>Open your private invitation on this device to get started.</p>;
  async function open() {
    setStatus("opening");
    try {
      const res=await fetch("/api/auth/session",{method:"POST",headers:{"X-Bloom-Invite":invite}});
      if (res.status===204) return window.location.replace("/");
    } catch { /* Keep the link available for a retry. */ }
    setStatus("failed");
  }
  return <>
    <p className="mb-4">Remember this browser for 90 days. Only open on your own device.</p>
    <Button disabled={status==="opening"} onClick={open}>{status==="opening"?"Opening…":"Open Bloom"}</Button>
    {status==="failed" && <p className="mt-3 text-error" role="alert">Couldn’t open Bloom. Check your connection or ask for a fresh invitation.</p>}
  </>;
}
