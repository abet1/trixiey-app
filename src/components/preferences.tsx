"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, CalendarRange, CalendarClock, Mail, Info, ChevronRight, Bell, Settings } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import { Button, Checkbox, EmptyState, Input, Select } from "./ui";
import { FloralCorner } from "./flowers";
import { iso, dateText } from "@/domain/planner";
import { offset } from "@/domain/days";

const pages = [
  ["/subjects","Subjects",BookOpen],["/schedule","Class schedule",CalendarClock],
  ["/semesters","Semester management",CalendarRange],["/letters","Letters",Mail],
  ["/notifications","Notifications",Bell],["/settings","Settings",Settings],["/about","About Bloom",Info],
] as const;

export function SignOutButton() {
  const [failed,setFailed]=useState(false);
  return <><Button variant="quiet" onClick={async()=>{
      const response=await fetch("/api/auth/session",{method:"DELETE"}).catch(()=>null);
      if (!response?.ok) return setFailed(true);
      try {localStorage.setItem("bloom-signout",String(Date.now()));} finally {window.location.replace("/login");}
    }}>Forget this browser</Button>
    {failed && <p role="alert">Couldn’t forget this browser. Check your connection.</p>}</>;
}

export function SettingsBody({close}: {close?: () => void}) {
  const {settings,zone,preferences} = useWorkspace();
  return <div className="grid gap-4">
    <p className="meta">Private planner · {zone}</p>
    <SignOutButton/>
    {!close && <form className="stack" onSubmit={e => {
      e.preventDefault();
      const nickname = String(new FormData(e.currentTarget).get("nickname")).trim();
      if (nickname) preferences({nickname});
    }}>
      <Input label="Nickname" name="nickname" required pattern=".*[^ ].*" maxLength={24} defaultValue={settings.nickname}/>
      <Button type="submit">Update nickname</Button>
    </form>}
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
  </div>;
}

export function NotificationsBody() {
  const {settings,preferences,data,today,clock} = useWorkspace();
  const [preview,setPreview] = useState("");
  const {quietStart,quietEnd,deadlineEnabled,dailyEnabled} = settings;
  const quiet = quietStart < quietEnd ? clock >= quietStart && clock < quietEnd : clock >= quietStart || clock < quietEnd;
  const due = data.tasks.filter(t => t.dueDate && !t.completedAt && t.dueDate >= iso(today) && t.dueDate <= iso(offset(today,1)));
  return <div className="stack">
    <p className="meta">Preview only. No device alerts are sent.</p>
    {deadlineEnabled && due.length ? <div>
      <h2 className="section-title">Due soon</h2>
      {due.map(t => <p className="row py-2" key={t.id}>{t.title}<span className="meta">{dateText(t.dueDate!)} {t.dueTime}</span></p>)}
    </div> : <EmptyState art={<FloralCorner className="w-16"/>} title="All caught up">No deadline reminders.</EmptyState>}
    {dailyEnabled && <p className="soft">Your daily reminder · Take a moment to plan your day.</p>}
    <Checkbox label="Daily reminder" checked={dailyEnabled} onChange={() => preferences({dailyEnabled:!dailyEnabled})}/>
    <Checkbox label="Deadline reminders" checked={deadlineEnabled} onChange={() => preferences({deadlineEnabled:!deadlineEnabled})}/>
    <div className="pair">
      <Input label="Quiet from" type="time" value={quietStart} onChange={e => e.target.value && preferences({quietStart:e.target.value})}/>
      <Input label="Until" type="time" value={quietEnd} onChange={e => e.target.value && preferences({quietEnd:e.target.value})}/>
    </div>
    {quietStart === quietEnd && <p role="alert" className="text-error">Choose different times.</p>}
    <Button disabled={quietStart===quietEnd} onClick={() => setPreview(quiet ? "Quiet hours · alert paused" : "Bloom · Time for a study break")}>Test reminder</Button>
    <p role="status">{preview}</p>
  </div>;
}
