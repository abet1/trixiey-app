"use client";

import {useState} from "react";
import {CalendarPlus,ListPlus} from "lucide-react";
import {useWorkspace} from "@/client/workspace";
import {colors,eventTypes,iso} from "@/domain/planner";
import type {AcademicEvent,Entity} from "@/domain/repository";
import {usePlannerWrite} from "./planner-write";
import {SubjectOptions,TaskEditor} from "./tasks";
import {BottomSheet,Button,Checkbox,ConfirmationDialog,Input,Select,TextArea} from "./ui";

export function QuickAdd() {
  const {day}=useWorkspace();
  const [mode,setMode]=useState<"event"|"task">();
  return <div className="quick-add" role="group" aria-label="Quick add">
    <Button variant="quiet" aria-haspopup="dialog" onClick={()=>setMode("task")}><ListPlus size={18}/>Add task</Button>
    <Button variant="quiet" aria-haspopup="dialog" onClick={()=>setMode("event")}><CalendarPlus size={18}/>Add event</Button>
    {mode==="task" && <TaskEditor defaultDate={iso(day)} close={()=>setMode(undefined)}/>}
    {mode==="event" && <EventEditor close={()=>setMode(undefined)}/>}
  </div>;
}

export function EventEditor({item,close}:{item?:Entity<"events">;close:()=>void}) {
  const {day,select,repo}=useWorkspace();
  const {run,busy,error,fail}=usePlannerWrite();
  const [removing,remove]=useState(false);
  const [start,date]=useState(item?.startDate??iso(day));
  const [end,until]=useState(item?.endDate??start);
  const [allDay,toggle]=useState(item?.allDay??true);
  const [color,paint]=useState(item?.color??"butter");
  const [from,setFrom]=useState(item?.startTime??"09:00");
  const [to,setTo]=useState(item?.endTime??"10:00");
  return <BottomSheet protectDraft title={item?"Edit event":"Add event"} onClose={()=>{if (!busy) close();}}>
    <form className="stack" onSubmit={e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      const read=(key:string)=>String(fields.get(key)??"").trim();
      if (!read("title")) return fail("Enter an event name.");
      if (start>end || (!allDay && start===end && from>=to)) return fail("End must follow the start.");
      const event:AcademicEvent={title:read("title"),kind:read("kind") as AcademicEvent["kind"],color,allDay,
        subjectId:read("subject")||null,startDate:start,endDate:end,notes:read("notes"),
        startTime:allDay?null:from,endTime:allDay?null:to};
      void run(event,intent=>repo.save("events",event,item,undefined,intent),item?"Event updated":"Event added",()=>{
        if (!item || item.startDate!==start) select(Date.parse(start));
        close();
      });
    }}>
      <fieldset disabled={busy} className="stack">
        <Input label="Event name" name="title" maxLength={160} defaultValue={item?.title}/>
        <div className="pair">
          <Select label="Type" name="kind" defaultValue={item?.kind}>
            {Object.entries(eventTypes).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </Select>
          <Select label="Subject" name="subject" defaultValue={item?.subjectId??""}>
            <SubjectOptions previous={item?.subjectId}/>
          </Select>
        </div>
        <Checkbox label="All day" checked={allDay} onChange={e=>toggle(e.target.checked)}/>
        <div className="pair">
          <Input type="date" required label="Starts" value={start} onChange={e=>{
            if (end===start || end<e.target.value) until(e.target.value);
            date(e.target.value);
          }}/>
          <Input type="date" required label="Ends" min={start} value={end} onChange={e=>until(e.target.value)}/>
        </div>
        {!allDay && <div className="pair">
          <Input type="time" required label="Start time" value={from} onChange={e=>setFrom(e.target.value)}/>
          <Input type="time" required label="End time" value={to} onChange={e=>setTo(e.target.value)}/>
        </div>}
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Select label="Color" value={color} onChange={e=>paint(e.target.value)}>
            {colors.map(c=><option key={c} value={c}>{c[0].toUpperCase()+c.slice(1)}</option>)}
          </Select>
          <span className={"dot mb-3 size-6 "+color} aria-hidden/>
        </div>
        <TextArea label="Notes" name="notes" defaultValue={item?.notes} maxLength={4000} rows={2}/>
      </fieldset>
      {error && !removing && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit" disabled={busy}>{busy?"Saving…":item?"Save changes":"Add event"}</Button>
      {item && <Button variant="quiet" disabled={busy} onClick={()=>{fail("");remove(true);}}>Delete event</Button>}
    </form>
    {item && removing && <ConfirmationDialog title="Delete event?" confirmLabel={busy?"Deleting…":"Delete"}
      onClose={()=>{if (!busy) {fail("");remove(false);}}}
      onConfirm={()=>void run(item,intent=>repo.archive("events",item,intent),"Event removed",close)}>
      <p>Remove “{item.title}” from every calendar view?</p>
      {error && <p role="alert" className="text-error">{error}</p>}
    </ConfirmationDialog>}
  </BottomSheet>;
}
