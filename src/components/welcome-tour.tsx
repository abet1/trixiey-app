"use client";

import {useState} from "react";
import {useWorkspace} from "@/client/workspace";
import {Button,Dialog} from "./ui";
import {Flower} from "./flowers";

export function WelcomeTour({replay=false}:{replay?:boolean}) {
  const {settings,repo}=useWorkspace();
  const [open,toggle]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState(false);

  async function finish() {
    if (saving) return;
    if (settings.welcomeDone) return toggle(false);
    setSaving(true);
    setError(false);
    try {
      await repo.save("settings",{...settings,welcomeDone:true},settings);
      toggle(false);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  const warning=error && <p role="alert">Couldn’t confirm your choice. Reconnect and refresh before trying again.</p>;
  return <>
    {replay ? <Button variant="quiet" aria-haspopup="dialog" onClick={()=>toggle(true)}>Explore Bloom</Button> :
      <section className="soft flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">Welcome to Bloom</h2>
        <div className="flex flex-wrap gap-2">
          <Button aria-haspopup="dialog" disabled={saving} onClick={()=>toggle(true)}>Take a tour</Button>
          <Button variant="quiet" disabled={saving} onClick={finish}>Skip</Button>
        </div>
        {!open && warning}
      </section>}
    {open && <Dialog title={"Welcome, "+settings.nickname} onClose={finish}>
      <div className="stack">
        <Flower species="Sunflower" className="mx-auto w-16"/>
        <p><strong>Plan your day.</strong> Check Home for today’s classes. Add a deadline in Tasks and it appears on Calendar.</p>
        <p><strong>Grow your garden.</strong> Finish a Focus session to plant a flower. Your garden stays yours on days off, too.</p>
        <p><strong>Find a quiet moment.</strong> Open Letters from Settings, or choose how Bloom greets you there.</p>
        {warning}
        <Button disabled={saving} onClick={finish}>{saving?"Saving…":"Got it"}</Button>
        {error && <Button variant="quiet" onClick={()=>toggle(false)}>Close without saving</Button>}
      </div>
    </Dialog>}
  </>;
}
