"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Archive, Pencil } from "lucide-react";
import { useWorkspace } from "@/client/workspace";
import { colors, iso, weekdays } from "@/domain/planner";
import type { Entity } from "@/domain/repository";
import { BottomSheet, Button, ConfirmationDialog, EmptyState, IconButton, Input, Select, TextArea } from "./ui";
import {nextMeeting,weekday as isoWeekday,firstMatch} from "@/domain/recurrence";
import {Timetable} from "./timetable";
import {useAcademicSave} from "./academic-save";

const labels = {subjects:"subject",semesters:"semester",schedules:"class"} as const;
type Kind = keyof typeof labels;
type EditItem = Entity<"subjects"> | Entity<"semesters"> | Entity<"schedules">;

function Editor({kind,item,close}: {kind:Kind;item?:EditItem;close:()=>void}) {
  const {repo,data,settings,today,day:selectedDay} = useWorkspace();
  const {busy,error,fail,overlap,reset,run}=useAcademicSave(close);
  const [intent]=useState(()=>({id:crypto.randomUUID(),operation:crypto.randomUUID()}));
  const course = item && "code" in item ? item:undefined;
  const term = item && "startDate" in item ? item:undefined;
  const slot = item && "weekday" in item ? item:undefined;
  const title = (item?"Edit ":"Add ")+labels[kind];
  const [color,setColor]=useState(course?.color??colors[0]);
  const [selected,setSubject]=useState(slot?.subjectId??data.subjects[0]?.id);
  const [day,choose]=useState(slot?.weekday??isoWeekday(selectedDay));
  const parent=data.semesters.find(t=>t.id===data.subjects.find(s=>s.id===selected)?.semesterId);
  const first=parent && firstMatch(Math.max(today,Date.parse(parent.startDate)),day);
  const changed=data.exceptions.filter(e=>e.scheduleId===slot?.id && e.action!=="restore").length;
  return <BottomSheet protectDraft title={title} onClose={()=>{if (!busy) close();}}>
    <form className="stack" onChange={reset} onSubmit={e=>{
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const read = (k:string)=>String(fields.get(k)||"").trim();
      const name = read("name");
      if (!name && kind!=="schedules") return fail("Enter a name.");
      if (kind==="semesters") {
        if (read("start")>read("end")) return fail("End date must follow the start.");
        void run(()=>repo.save("semesters",{name,startDate:read("start"),endDate:read("end")},term,overlap,intent),"Semester saved");
      } else if (kind==="subjects") {
        void run(()=>repo.save("subjects",{name,semesterId:read("semester"),room:read("room"),professor:read("professor"),
          code:read("code"),color:read("color"),notes:read("notes")},course,overlap,intent),"Subject saved");
      } else {
        const weekday = Number(read("weekday"));
        const subjectId = read("subject");
        const startTime = read("start"),endTime = read("end");
        if (startTime>=endTime) return fail("Choose an end time after the start.");
        if (!read("classType")) return fail("Enter a class type.");
        if (!parent || firstMatch(Date.parse(parent.startDate),weekday)>Date.parse(parent.endDate))
          return fail("This weekday falls outside the semester.");
        void run(()=>repo.save("schedules",{weekday,subjectId,startTime,endTime,room:read("room"),
          classType:read("classType"),notes:read("notes")},slot,overlap,intent),"Class saved");
      }
    }}>
      <fieldset className="stack" disabled={busy}>
      {kind!=="schedules" && <Input label="Name" name="name" maxLength={160} defaultValue={term?.name??course?.name}/>}
      {kind==="semesters" && <div className="pair">
        <Input type="date" label="Start date" name="start" required defaultValue={term?.startDate??iso(today)}/>
        <Input type="date" label="End date" name="end" required defaultValue={term?.endDate}/>
      </div>}
      {kind==="subjects" && <>
        <Select label="Semester" required name="semester" defaultValue={course?.semesterId??settings.activeSemesterId??""}>
          {data.semesters.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
        <Input label="Subject code" maxLength={160} name="code" defaultValue={course?.code}/>
        <Input label="Professor" maxLength={160} name="professor" defaultValue={course?.professor}/>
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <Select label="Color" name="color" value={color} onChange={e=>setColor(e.target.value)}>
          {colors.map(color=><option key={color}>{color}</option>)}
        </Select>
        <span aria-hidden className={"dot mb-3 size-6 "+color}/>
        </div>
      </>}
      {kind==="schedules" && <>
        <Select label="Subject" required name="subject" value={selected} onChange={e=>setSubject(e.target.value)}>
          {data.subjects.map(s=><option key={s.id} value={s.id}>{s.name}
            {data.subjects.some(c=>c.name===s.name && c.id!==s.id) && " · "+data.semesters.find(t=>t.id===s.semesterId)?.name}
          </option>)}
        </Select>
        <Select label="Weekday" name="weekday" value={day} onChange={e=>choose(Number(e.target.value))}>
          {weekdays.map((d,i)=><option key={d} value={i+1}>{d}</option>)}
        </Select>
        <div className="pair">
          <Input label="Start time" type="time" name="start" required defaultValue={slot?.startTime}/>
          <Input label="End time" type="time" name="end" required defaultValue={slot?.endTime}/>
        </div>
        <Input label="Class type" name="classType" maxLength={160} required defaultValue={slot?.classType??"Lecture"} placeholder="Lecture, lab, seminar…"/>
        <p className="meta" aria-live="polite">{parent && first!==undefined && first<=Date.parse(parent.endDate)
          ?"Weekly from "+iso(first)+" through "+parent.endDate+".":"No upcoming dates in this semester."}
          {slot && " Edits affect the full series. "+changed+" individual changes."}</p>
      </>}
      {kind!=="semesters" && <Input label="Classroom" maxLength={160} name="room" defaultValue={slot?.room??course?.room}/>}
      {kind!=="semesters" && <TextArea label={kind==="subjects"?"Subject notes (optional)":"Class notes (optional)"}
        name="notes" maxLength={4000} rows={3} defaultValue={slot?.notes??course?.notes}/>}
      </fieldset>
      {error && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit" disabled={busy}>{busy?"Saving…":overlap?"Save anyway":"Save "+labels[kind]}</Button>
    </form>
  </BottomSheet>;
}

export function Academics({kind,embedded=false}: {kind:Kind;embedded?:boolean}) {
  const {repo,data,settings,today,clock} = useWorkspace();
  const [editor,edit] = useState<EditItem|"new">();
  const [deleting,remove] = useState<EditItem>();
  const missing = kind==="schedules" && !data.subjects.length ? "/subjects":
    kind==="subjects" && !data.semesters.length ? "/semesters":null;
  const items: EditItem[] = [...data[kind]];
  items.sort((a,b)=>"weekday" in a && "weekday" in b ? a.weekday-b.weekday || a.startTime.localeCompare(b.startTime):
    "name" in a && "name" in b ? a.name.localeCompare(b.name):0);
  const archive=useAcademicSave(()=>remove(undefined));
  const active=useAcademicSave(()=>{});
  return <>
    <div className="row academic-title gap-y-2">
      {embedded ? <h2 className="section-title">Weekly classes</h2> :
        <h1>{{subjects:"Subjects",schedules:"Class schedule",semesters:"Semesters"}[kind]}</h1>}
      {!missing && <Button variant="quiet" aria-haspopup="dialog" onClick={()=>edit("new")}><Plus size={18}/>Add {labels[kind]}</Button>}
    </div>
    {missing && <Link className="button primary" href={missing}>Set up {missing.slice(1)} first</Link>}
    {kind==="schedules" && !!items.length && <p className="meta">Tap a class in the timetable to change one date. Edit its weekly series below to change every week.</p>}
    {kind==="semesters" && !!items.length && <div>
      <Select label="Active semester" disabled={active.busy} value={settings.activeSemesterId??""}
        onChange={e=>{
          const activeSemesterId=e.target.value||null;
          void active.run(()=>repo.save("settings",{...settings,activeSemesterId},settings),"Active semester updated");
        }}>
        <option value="">None</option>
        {data.semesters.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
      </Select>
      <p className="meta mt-2">{active.busy?"Updating…":"Used for new subjects. All current semesters appear on your calendar."}</p>
      {active.error && <p role="alert" className="text-error">{active.error}</p>}
    </div>}
    {kind==="schedules" && items.length>0 && <Timetable/>}
    {!items.length && <EmptyState title="Nothing here yet">{kind==="schedules" ?
      "Weekly classes appear on your calendar throughout the subject’s semester." :
      "Create a "+labels[kind]+" to get started."}</EmptyState>}
    <div className="divide-y divide-line">
      {kind==="schedules" && items.length>0 && <h2 className="section-title pb-2">Weekly series</h2>}
      {items.map(item=>{
        const course = "weekday" in item ? data.subjects.find(s=>s.id===item.subjectId) : "code" in item ? item : null;
        const title = "name" in item ? item.name : course?.name;
        const next="weekday" in item && nextMeeting(data,item.id,today,clock);
        const info = "weekday" in item ? [weekdays[item.weekday-1],item.startTime+" – "+item.endTime,item.classType,item.room||course?.room,next && "Next "+next.date+" "+next.startTime]:
          "code" in item ? [item.code,item.professor,item.room,data.semesters.find(t=>t.id===item.semesterId)?.name]:
          [settings.activeSemesterId===item.id && "Active",item.startDate+" to "+item.endDate];
        return <div className="flex items-center" key={item.id}>
          <button className="entry" aria-haspopup="dialog" onClick={()=>edit(item)}>
            {course && <span className={"dot "+course.color}/>}
            <span><strong>{title}</strong><span className="meta block">{info.filter(Boolean).join(" · ")}</span></span>
            {kind==="schedules" && <><span className="sr-only">Edit weekly series</span><Pencil size={16} className="ml-auto" aria-hidden/></>}
          </button>
          <IconButton label={"Archive "+title} aria-haspopup="dialog" onClick={()=>{archive.reset();remove(item);}}><Archive size={18}/></IconButton>
        </div>;
      })}
    </div>
    <div className="row">
      {kind!=="subjects" && <Link className="button quiet" href="/subjects">Subjects</Link>}
      {kind!=="schedules" && <Link className="button quiet" href="/schedule">Class schedule</Link>}
      {kind!=="semesters" && <Link className="button quiet" href="/semesters">Semesters</Link>}
    </div>
    {editor && <Editor item={editor==="new"?undefined:editor} kind={kind} close={()=>edit(undefined)}/>}
    {deleting && <ConfirmationDialog title={"Archive "+labels[kind]+"?"} confirmLabel={archive.busy?"Archiving…":"Archive"}
      onClose={()=>{if (!archive.busy) remove(undefined);}}
      onConfirm={()=>void archive.run(()=>repo.archive(kind,deleting),"Archived")}>
      <p>{kind==="schedules"?"Remove this weekly series from the timetable?":
        "Linked classes will disappear from the timetable. Tasks, events and study history will be kept."}</p>
      {archive.error && <p role="alert" className="text-error">{archive.error}</p>}
    </ConfirmationDialog>}
  </>;
}
