"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import { colors, iso, subject, weekdays } from "@/domain/planner";
import type { Entity } from "@/domain/repository";
import { BottomSheet, Button, ConfirmationDialog, EmptyState, IconButton, Input, Select } from "./ui";

const labels = {subjects:"subject",semesters:"semester",schedules:"class"} as const;
type Kind = keyof typeof labels;
type EditItem = Entity<"subjects"> | Entity<"semesters"> | Entity<"schedules">;

function Editor({kind,item,close}: {kind:Kind;item?:EditItem;close:()=>void}) {
  const {repo,data,settings,today,commit} = useWorkspace();
  const [error,fail] = useState("");
  const [overlap,allow] = useState(false);
  const course = item && "code" in item ? item:undefined;
  const term = item && "startDate" in item ? item:undefined;
  const slot = item && "weekday" in item ? item:undefined;
  const title = (item?"Edit ":"Add ")+labels[kind];
  return <BottomSheet title={title} onClose={close}>
    <form className="stack" onChange={()=>{fail("");allow(false);}} onSubmit={e=>{
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const read = (k:string)=>String(fields.get(k)||"").trim();
      const name = read("name");
      if (!name && kind!=="schedules") return fail("Enter a name.");
      if (kind==="semesters") {
        if (read("start")>read("end")) return fail("End date must follow the start.");
        commit(repo.save("semesters",{name,startDate:read("start"),endDate:read("end")},term),"Semester saved");
      } else if (kind==="subjects") {
        commit(repo.save("subjects",{name,semesterId:read("semester"),room:read("room"),professor:read("professor"),
          code:read("code"),color:read("color")},course),"Subject saved");
      } else {
        const weekday = Number(read("weekday"));
        const subjectId = read("subject");
        const startTime = read("start"),endTime = read("end");
        if (startTime>=endTime) return fail("Choose an end time after the start.");
        const selectedTerm = data.semesters.find(t=>t.id===subject(data,subjectId)?.semesterId);
        const collides = data.schedules.some(s=>{
          const other = data.semesters.find(t=>t.id===subject(data,s.subjectId)?.semesterId);
          return other && selectedTerm && other.startDate<=selectedTerm.endDate && selectedTerm.startDate<=other.endDate &&
            s.id!==slot?.id && s.weekday===weekday && s.startTime<endTime && s.endTime>startTime;
        });
        if (collides && !overlap) {allow(true);return fail("This overlaps another class. Save anyway?");}
        commit(repo.save("schedules",{weekday,subjectId,startTime,endTime,room:read("room")},slot),"Class saved");
      }
      close();
    }}>
      {kind!=="schedules" && <Input label="Name" name="name" maxLength={160} defaultValue={term?.name??course?.name}/>}
      {kind==="semesters" && <div className="pair">
        <Input type="date" label="Start date" name="start" required defaultValue={term?.startDate??iso(today)}/>
        <Input type="date" label="End date" name="end" required defaultValue={term?.endDate}/>
      </div>}
      {kind==="subjects" && <>
        <Select label="Semester" required name="semester" defaultValue={course?.semesterId??settings.activeSemesterId??""}>
          {data.semesters.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
        <Input label="Course code" name="code" defaultValue={course?.code}/>
        <Input label="Professor" name="professor" defaultValue={course?.professor}/>
        <Select label="Color" name="color" defaultValue={course?.color}>
          {colors.map(color=><option key={color}>{color}</option>)}
        </Select>
      </>}
      {kind==="schedules" && <>
        <Select label="Subject" required name="subject" defaultValue={slot?.subjectId}>
          {data.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <Select label="Weekday" name="weekday" defaultValue={slot?.weekday??(new Date(today).getUTCDay()||7)}>
          {weekdays.map((d,i)=><option key={d} value={i+1}>{d}</option>)}
        </Select>
        <div className="pair">
          <Input label="Start time" type="time" name="start" required defaultValue={slot?.startTime}/>
          <Input label="End time" type="time" name="end" required defaultValue={slot?.endTime}/>
        </div>
        <p className="meta">Repeats weekly within the subject’s semester. Edits affect the entire series.</p>
      </>}
      {kind!=="semesters" && <Input label="Classroom" name="room" defaultValue={slot?.room??course?.room}/>}
      {error && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit">{overlap?"Save anyway":"Save "+labels[kind]}</Button>
    </form>
  </BottomSheet>;
}

export function Academics({kind}: {kind:Kind}) {
  const {repo,data,commit,settings,preferences} = useWorkspace();
  const [editor,edit] = useState<EditItem|"new">();
  const [deleting,remove] = useState<EditItem>();
  const missing = kind==="schedules" && !data.subjects.length ? "/subjects":
    kind==="subjects" && !data.semesters.length ? "/semesters":null;
  const items: EditItem[] = [...data[kind]];
  items.sort((a,b)=>"weekday" in a && "weekday" in b ? a.weekday-b.weekday || a.startTime.localeCompare(b.startTime):
    "name" in a && "name" in b ? a.name.localeCompare(b.name):0);
  const blocked = deleting && (kind==="subjects" ?
    [...data.tasks,...data.events,...data.schedules,...data.sessions].some(r=>r.subjectId===deleting.id):
    kind==="semesters" && (settings.activeSemesterId===deleting.id || data.subjects.some(r=>r.semesterId===deleting.id)));
  return <>
    <div className="row">
      <h1>{{subjects:"Subjects",schedules:"Class schedule",semesters:"Semesters"}[kind]}</h1>
      {!missing && <Button variant="quiet" aria-haspopup="dialog" onClick={()=>edit("new")}><Plus size={18}/>Add {labels[kind]}</Button>}
    </div>
    {missing && <Link className="button primary" href={missing}>Set up {missing.slice(1)} first</Link>}
    {kind==="semesters" && <Select label="Default semester" value={settings.activeSemesterId??""}
      onChange={e=>preferences({activeSemesterId:e.target.value||null})}>
      <option value="">None</option>
      {data.semesters.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
    </Select>}
    {!items.length && <EmptyState title="Nothing here yet">Create a {labels[kind]} to get started.</EmptyState>}
    <div className="divide-y divide-line">
      {items.map(item=>{
        const course = "weekday" in item ? subject(data,item.subjectId) : "code" in item ? item : null;
        const title = "name" in item ? item.name : course?.name;
        const info = "weekday" in item ? [weekdays[item.weekday-1],item.startTime+" – "+item.endTime,item.room||course?.room]:
          "code" in item ? [item.code,item.professor,item.room,data.semesters.find(t=>t.id===item.semesterId)?.name]:
          [item.startDate+" to "+item.endDate];
        return <div className="flex items-center" key={item.id}>
          <button className="entry" aria-haspopup="dialog" onClick={()=>edit(item)}>
            {course && <span className={"dot "+course.color}/>}
            <span><strong>{title}</strong><span className="meta block">{info.filter(Boolean).join(" · ")}</span></span>
          </button>
          <IconButton label={"Delete "+title} aria-haspopup="dialog" onClick={()=>remove(item)}><Trash2 size={18}/></IconButton>
        </div>;
      })}
    </div>
    <div className="row">
      {kind!=="subjects" && <Link className="button quiet" href="/subjects">Subjects</Link>}
      {kind!=="schedules" && <Link className="button quiet" href="/schedule">Class schedule</Link>}
      {kind!=="semesters" && <Link className="button quiet" href="/semesters">Semesters</Link>}
    </div>
    {editor && <Editor item={editor==="new"?undefined:editor} kind={kind} close={()=>edit(undefined)}/>}
    {deleting && (blocked ? <BottomSheet title="Still in use" onClose={()=>remove(undefined)}>
      This {labels[kind]} is linked to other records or set as the default. Unlink it first. Study history stays intact.
    </BottomSheet> : <ConfirmationDialog title={"Delete "+labels[kind]+"?"} confirmLabel="Delete"
      onClose={()=>remove(undefined)} onConfirm={()=>{commit(repo.archive(kind,deleting),"Removed");remove(undefined);}}>
      {kind==="schedules"?"Remove this class from every week?":"Remove this record from the prototype?"}
    </ConfirmationDialog>)}
  </>;
}
