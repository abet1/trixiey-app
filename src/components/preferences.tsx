"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, CalendarRange, CalendarClock, Mail, Info, ChevronRight, Bell, Settings } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import {clearTimers} from "@/client/timer-storage";
import { ConfirmationDialog, Button, EmptyState, Select } from "./ui";
import {InstallationGuide} from "./app-runtime";
import {ExportPlanner} from "./export-planner";
import {ProfileForm} from "./profile-form";
import { FloralCorner } from "./flowers";
import { iso, dateText } from "@/domain/planner";
import {PushSettings} from "./push-settings";
import { offset } from "@/domain/days";

const pages = [
  ["/subjects","Subjects",BookOpen],["/schedule","Class schedule",CalendarClock],
  ["/semesters","Semester management",CalendarRange],["/letters","Letters",Mail],
  ["/notifications","Notifications",Bell],["/settings","Settings",Settings],["/about","About Bloom",Info],
] as const;

export function ClearTimerButton() {
  const [confirm,ask]=useState(false);
  const [busy,wait]=useState(false);
  const [error,fail]=useState("");
  async function forget() {
    if (busy) return;
    wait(true);
    try {await clearTimers();}
    catch {
      wait(false);
      fail("Could not clear the local timer. Check browser storage and try again.");
      return;
    }
    try {localStorage.setItem("bloom-clear-timers",String(Date.now()));}
    finally {window.location.reload();}
  }
  return <><Button variant="quiet" onClick={()=>ask(true)}>Clear local timer data</Button>
    {confirm && <ConfirmationDialog title="Clear local timer data?" confirmLabel={busy?"Clearing...":"Discard local timer data"}
      onConfirm={()=>void forget()} onClose={()=>{if (!busy) ask(false);}}>
      <p>This clears the active timer and all unsynced sessions in this browser. Synced records stay in Bloom.</p>
      {error && <p role="alert">{error}</p>}
    </ConfirmationDialog>}</>;
}

export function SettingsBody({close}: {close?: () => void}) {
  const {settings,zone,preferences} = useWorkspace();
  return <div className="grid gap-4">
    <p className="meta">Shared planner · {zone}</p>
    {!close && <ProfileForm/>}
    <Select label="Start the week on" value={settings.sunday ? "Sunday":"Monday"}
      onChange={e => preferences({sunday:e.target.value === "Sunday"})}>
      <option>Monday</option><option>Sunday</option>
    </Select>
    <div className="divide-y divide-line">
      {pages.filter(([href]) => close || href !== "/settings").map(([href,name,Icon]) =>
        <Link className="menu-line" key={href} href={href} onClick={close}>
          <Icon size={20} aria-hidden/>{name}<ChevronRight className="ml-auto" size={18} aria-hidden/>
        </Link>)}
    </div>
    <InstallationGuide/>
    {!close && <ExportPlanner/>}
    <ClearTimerButton/>
  </div>;
}

export function NotificationsBody() {
  const {data,today} = useWorkspace();
  const due = data.tasks.filter(t => t.dueDate && !t.completedAt && t.dueDate >= iso(today) && t.dueDate <= iso(offset(today,1)));
  return <div className="stack">
    {due.length ? <div>
      <h2 className="section-title">Due soon</h2>
      {due.map(t => <p className="row py-2" key={t.id}>{t.title}<span className="meta">{dateText(t.dueDate!)} {t.dueTime}</span></p>)}
    </div> : <EmptyState art={<FloralCorner className="w-16"/>} title="All caught up">No deadline reminders.</EmptyState>}
    <PushSettings/>
  </div>;
}
