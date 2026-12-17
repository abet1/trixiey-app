"use client";

import {useRef,useState} from "react";
import {useWorkspace} from "@/client/workspace";
import {SaveError} from "@/client/repository";
import type {Intent} from "@/domain/repository";

// Keep a creation UUID for this editor, and reuse the mutation key on an unchanged retry.
export function usePlannerWrite() {
  const {notify}=useWorkspace();
  const last=useRef<(Intent & {body:string})|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState("");
  async function run(input:unknown,write:(intent:Intent)=>Promise<unknown>,message:string,done:()=>void) {
    if (busy) return;
    const body=JSON.stringify(input);
    const intent=last.current?.body===body ? last.current : {
      id:last.current?.id??crypto.randomUUID(),operation:crypto.randomUUID(),body,
    };
    last.current=intent;
    fail("");
    setBusy(true);
    try {
      await write(intent);
      last.current=null;
      if (message) notify(message);
      done();
    } catch (error) {
      const code=error instanceof SaveError?error.message:"";
      if (code==="OFFLINE") fail("Offline. Your changes have not been saved. Reconnect and try again.");
      else if (["CONFLICT","STALE","NOT_FOUND"].includes(code))
        fail("This item changed. Refresh to check the latest version.");
      else if (["INVALID_INPUT","INVALID_REFERENCE","INVALID_SUBJECT"].includes(code))
        fail("Check the subject, dates and times, then try again.");
      else if (code==="TOO_LARGE") fail("This item is too long. Shorten your notes or steps.");
      else if (code==="QUOTA") fail("Too many saves. Wait a minute and try again.");
      else fail("Save unconfirmed. Check your connection and try again.");
    } finally {setBusy(false);}
  }
  return {busy,error,fail,run};
}
