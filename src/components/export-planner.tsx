"use client";

import {useRef,useState} from "react";
import {Button,Input} from "./ui";

export function ExportPlanner() {
  const field=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState("");
  const [notice,tell]=useState("");
  async function download() {
    if(busy || !field.current) return;
    const key=field.current.value.trim();
    field.current.value="";
    fail("");
    tell("");
    if(!/^[a-f0-9]{64}$/.test(key)) return fail("Check the owner export key.");
    setBusy(true);
    try {
      const response=await fetch("/api/v1/export",{method:"POST",headers:{Authorization:"Bearer "+key},
        credentials:"omit",cache:"no-store",redirect:"error"});
      if(response.status===401) return fail("Check the owner export key.");
      if(response.status===413) return fail("This export is too large. Use a private spreadsheet backup.");
      if(!response.ok || !response.headers.get("content-type")?.startsWith("application/json")) throw Error();
      const file=URL.createObjectURL(await response.blob());
      const link=document.createElement("a");
      link.href=file;
      link.download="bloom-export-"+new Date().toISOString().slice(0,10)+".json";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(file),60000);
      tell("Download requested. Check your downloads and keep the file private.");
    } catch {fail("Couldn’t export. Check your connection and the owner’s export configuration, then retry.");}
    finally {setBusy(false);}
  }
  return <details>
    <summary className="cursor-pointer py-3 font-bold">Export planner data</summary>
    <form className="stack" autoComplete="off" onSubmit={e=>{e.preventDefault();void download();}}>
      <p>For the owner only. This private JSON includes archived records and unreleased letters.
        Sync pending focus sessions on each device first. Unsynced sessions are excluded.</p>
      <Input label="Owner export key" type="password" ref={field} autoComplete="off" required maxLength={64} disabled={busy}/>
      <Button type="submit" disabled={busy}>{busy?"Preparing export…":"Download private JSON"}</Button>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </form>
  </details>;
}
