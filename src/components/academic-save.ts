"use client";

import {useState} from "react";
import {SaveError} from "@/client/repository";
import {useWorkspace} from "@/client/workspace";

export function useAcademicSave(close:()=>void) {
  const {notify,data}=useWorkspace();
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState("");
  const [overlap,confirm]=useState(false);
  function reset() {fail("");confirm(false);}
  async function run(action:()=>Promise<unknown>,message:string) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      notify(message);
      close();
    } catch (err) {
      reset();
      const code=err instanceof SaveError ? err.message : "";
      if (code==="OFFLINE") fail("Offline. Your changes have not been saved. Reconnect and try again.");
      else if (err instanceof SaveError && err.conflict) {
        const {date,startTime,endTime,subjectId}=err.conflict;
        const course=data.subjects.find(s=>s.id===subjectId);
        fail("Overlaps "+(course?.name??"another class")+" on "+date+" ("+startTime+"–"+endTime+"). Keep both?");
        confirm(true);
      } else if (code==="INVALID_REFERENCE" || code==="INVALID_OCCURRENCE") {
        fail("Check the semester dates and weekday. Restore affected exceptions before changing the series.");
      } else if (code==="STALE" || code==="CONFLICT" || code==="NOT_FOUND") {
        fail("This record changed. Refresh to see the latest version.");
      } else if (code==="INVALID_INPUT") fail("Check the required fields, dates and times.");
      else fail("Save unconfirmed. Check the connection and refresh before trying again.");
    } finally {setBusy(false);}
  }
  return {busy,error,fail,overlap,reset,run};
}
