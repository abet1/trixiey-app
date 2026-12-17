"use client";

import { Plus, Trash2, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { dateText, iso, dayPlan, deadlineStatus, subject, taskOrder, taskMatches, taskViews, type TaskSort, type TaskView } from "@/domain/planner";
import type { Task, Entity, Priority } from "@/domain/repository";
import {usePlannerWrite} from "./planner-write";
import { Notebook } from "./meadow";
import { useWorkspace } from "@/client/workspace";
import { BottomSheet, Button, Checkbox, ConfirmationDialog, EmptyState, IconButton, Input, ProgressBar, Select, Tabs, TextArea } from "./ui";

export function SubjectOptions({empty="No subject",previous}: {empty?:string;previous?:string|null}) {
  const {data} = useWorkspace();
  return <>
    <option value="">{empty}</option>
    {data.pastSubjects?.filter(s=>s.id===previous).map(s=><option key={s.id} value={s.id}>{s.name} (archived)</option>)}
    {data.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
  </>;
}

export function TaskEditor({item,close,defaultDate}: {defaultDate?:string;item?:Entity<"tasks">;close:()=>void}) {
  const {repo} = useWorkspace();
  const {busy,error,fail:setError,run}=usePlannerWrite();
  const [complete,setComplete]=useState(!!item?.completedAt);
  const [deadlineReset,resetDeadline]=useState(0);
  const [draftId,renew]=useState(()=>crypto.randomUUID());
  const [subtasks,setSubtasks] = useState(item?.subtasks ?? []);
  const [draft,setDraft] = useState("");
  const newSubtask = () => ({id:draftId,title:draft.trim(),completedAt:null});
  function append() {
    if (draft.trim()) setSubtasks([...subtasks,newSubtask()]);
    setDraft("");renew(crypto.randomUUID());
  }
  return <BottomSheet protectDraft title={item ? "Edit task":"Add task"} onClose={()=>{if (!busy) close();}}>
    <form className="stack" onSubmit={e => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const read = (key:string) => String(fields.get(key) ?? "").trim();
      const title = read("title");
      if (!title) return setError("Give your task a name.");
      if (read("time") && !read("date")) return setError("Choose a date for this time.");
      const task: Task = {
        title,notes:read("notes"),dueDate:read("date") || null,dueTime:read("time") || null,
        subjectId:read("subject") || null,priority:read("priority") as Priority,
        subtasks:draft.trim() ? [...subtasks,newSubtask()] : subtasks,completedAt:complete?(item?.completedAt??"pending"):null,
      };
      void run(task,intent=>repo.save("tasks",task,item,undefined,intent),item ? "Task updated":"Task added",close);
    }}>
      <fieldset disabled={busy} className="stack">
      <Input name="title" label="Task name" maxLength={160} defaultValue={item?.title}/>
      {/* Reset both native editors together, including any partial date/time segments. */}
      <div className="pair" key={deadlineReset}>
        <Input name="date" type="date" label="Due date (optional)"
          defaultValue={deadlineReset ? undefined : item ? item.dueDate ?? undefined : defaultDate}/>
        <Input name="time" type="time" label="Due time"
          defaultValue={deadlineReset ? undefined : item?.dueTime ?? undefined}/>
      </div>
      <Button data-edits variant="quiet" onClick={()=>resetDeadline(n=>n+1)}>Clear deadline</Button>
      <Select name="subject" label="Subject" defaultValue={item?.subjectId ?? ""}><SubjectOptions previous={item?.subjectId}/></Select>
      <Select name="priority" label="Priority" defaultValue={item?.priority ?? "normal"}>
        <option value="urgent">Urgent</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option>
      </Select>
      <TextArea name="notes" label="Notes (optional)" rows={2} maxLength={4000} defaultValue={item?.notes}/>
      <div>
        {subtasks.map((sub,index) => <div key={sub.id} className="row">
          <Checkbox label={<span className="sr-only">Complete {sub.title}</span>} checked={!!sub.completedAt} onChange={() => {
            const stamp = new Date().toISOString();
            setSubtasks(subtasks.map(s => s.id===sub.id ? {...s,completedAt:s.completedAt?null:stamp} : s));
          }}/>
          <div className="min-w-0 flex-1">
            <input aria-label={"Step "+(index+1)} value={sub.title} maxLength={160} required
              onChange={e=>setSubtasks(subtasks.map(s=>s.id===sub.id?{...s,title:e.target.value}:s))}/>
          </div>
          <IconButton data-edits label={"Remove subtask "+sub.title} onClick={() => setSubtasks(subtasks.filter(s => s.id!==sub.id))}><X size={18}/></IconButton>
        </div>)}
        <div className="flex items-end gap-1">
          <Input label="Subtasks" placeholder="Add a step" value={draft} maxLength={160} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {if (e.key==="Enter") {e.preventDefault();append();}}}/>
          <IconButton label="Add subtask" onClick={append}><Plus/></IconButton>
        </div>
      </div>
      {!!subtasks.length && subtasks.every(step=>step.completedAt) && !complete &&
        <p className="meta">All steps done. Mark the task complete too?</p>}
      <Checkbox label="Task completed" checked={complete} onChange={e=>setComplete(e.target.checked)}/>
      </fieldset>
      {error && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit" disabled={busy}>{busy?"Saving…":item ? "Save changes" : "Add task"}</Button>
    </form>
  </BottomSheet>;
}

function TaskRow({item,compact,edit,remove}:{item:Entity<"tasks">;compact:boolean;edit:()=>void;remove:()=>void}) {
  const {repo,data,today,clock}=useWorkspace();
  const {busy,error,run}=usePlannerWrite();
  const course=subject(data,item.subjectId);
  const steps=item.subtasks.length;
  const completed=item.subtasks.filter(s=>s.completedAt).length;
  const status=deadlineStatus(item,today,clock);
  return <li aria-busy={busy}>
    <div className="task-line">
      <Checkbox aria-label={item.title} label="" disabled={busy} checked={!!item.completedAt} onChange={()=>{
        const change={...item,completedAt:item.completedAt?null:"pending"};
        void run(change,intent=>repo.save("tasks",change,item,undefined,intent),"",()=>{});
      }}/>
      <button className="min-w-0 py-2 text-left" disabled={busy} aria-label={"Edit "+item.title} aria-haspopup="dialog" onClick={edit}>
        <span className={item.completedAt?"text-muted line-through":"font-extrabold"}>{item.title}</span>
        <span className="meta block">
          {busy && "Saving… "}
          {status==="Overdue" && <strong className="text-error">Overdue · </strong>}
          {[course?.name,!compact && item.dueDate && dateText(item.dueDate),item.dueTime,
            !compact && !item.completedAt && status!=="Overdue" && status,
            steps ? completed+"/"+steps+" steps":null].filter(Boolean).join(" · ")}
        </span>
        {!compact && item.notes && <span className="meta block truncate">{item.notes}</span>}
      </button>
      {(!compact || ["high","urgent"].includes(item.priority)) && <span className={"priority "+item.priority}>{item.priority}</span>}
      <IconButton label={"Remove "+item.title} disabled={busy} aria-haspopup="dialog" onClick={remove}><Trash2 size={17}/></IconButton>
    </div>
    {error && <p role="alert" className="text-meta text-error">{error}</p>}
  </li>;
}

export function TaskSection({compact=false,initialView="All"}: {compact?:boolean;initialView?:TaskView}) {
  const {data,repo,day,today,clock} = useWorkspace();
  const [editor,edit] = useState<Entity<"tasks"> | "new">();
  const [removing,remove] = useState<Entity<"tasks">>();
  const [query,search] = useState("");
  const [course,filterCourse] = useState("");
  const [priority,filterPriority] = useState("");
  const [due,filterDue] = useState("");
  const [sort,order] = useState<TaskSort>("Deadline");
  const deletion=usePlannerWrite();
  const [view,setView]=useState<TaskView>(initialView);
  const [filters,show] = useState(false);
  const visible = compact ? dayPlan(data,day).tasks : data.tasks.filter(t =>
    (!course || course===t.subjectId) && (!priority || priority===t.priority) &&
    (!due || (due==="Undated" ? !t.dueDate : !!t.dueDate)) &&
    [t.title,t.notes,...t.subtasks.map(s=>s.title)].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
    .sort(taskOrder(sort));
  const entries=visible.filter(t=>taskMatches(t,view,today,clock));
  const done = entries.filter(t=>t.completedAt).length;
  const filtered = query || course || priority || due;
  const canClear=filtered || view!=="All" || sort!=="Deadline";

  function list() {
    return entries.length ? <ul className="divide-y divide-line">
      {entries.map(item=><TaskRow key={item.id} item={item} compact={compact} edit={()=>edit(item)}
        remove={()=>{deletion.fail("");remove(item);}}/>)}
    </ul> : <EmptyState art={<Notebook/>} title={filtered ? "No matches" : view==="Completed" ? "No completed tasks yet" : view==="Open" || view==="Overdue" ? "All caught up" : "No tasks yet"}>
      {filtered ? "Try clearing your filters." : "Add a little something to get started."}
    </EmptyState>;
  }
  return <section aria-label="Task list">
    <div className="row mb-3">
      {compact ? <h2 className="section-title">{day===today ? "Today’s tasks":"Tasks · "+dateText(iso(day))}</h2> : <h1>Tasks</h1>}
      {!compact && <Button variant="quiet" aria-haspopup="dialog" onClick={()=>edit("new")}><Plus size={18}/>Add task</Button>}
    </div>
    {!compact && <div className="mb-4 grid gap-3">
      <div className="flex items-center gap-2">
        <input type="search" aria-label="Search tasks" placeholder="Search tasks and notes" value={query} onChange={e=>search(e.target.value)}/>
        <IconButton label="Filters and sorting" aria-expanded={filters} onClick={()=>show(!filters)}><SlidersHorizontal/></IconButton>
      </div>
      {filters && <div className="pair">
        <Select label="Subject" value={course} onChange={e=>filterCourse(e.target.value)}><SubjectOptions empty="All subjects"/></Select>
        <Select label="Priority" value={priority} onChange={e=>filterPriority(e.target.value)}>
          <option value="">All priorities</option><option value="urgent">Urgent</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option>
        </Select>
        <Select label="Due" value={due} onChange={e=>filterDue(e.target.value)}>
          <option value="">Any date</option><option>Dated</option><option>Undated</option>
        </Select>
        <Select label="Sort by" value={sort} onChange={e=>order(e.target.value as TaskSort)}><option>Deadline</option><option>Priority</option><option>Newest</option></Select>
      </div>}
      {canClear && <Button variant="quiet" onClick={()=>{search("");filterCourse("");filterPriority("");filterDue("");order("Deadline");setView("All");}}>Clear filters</Button>}
    </div>}
    {!!entries.length && <div className="mb-2 flex items-center gap-4 text-meta font-bold">
      <ProgressBar label="Tasks complete" value={done} max={entries.length}/>
      <span className="shrink-0">{done} of {entries.length} done</span>
    </div>}
    {compact ? list() : <div className="task-views"><Tabs label="Filter tasks" lazy
      selectedIndex={taskViews.indexOf(view)} onSelect={index=>setView(taskViews[index])}
      items={taskViews.map(label=>({label,panel:label===view?list():null}))}/></div>}
    {editor && <TaskEditor defaultDate={view==="Today"?iso(today):undefined} item={editor==="new"?undefined:editor} close={()=>edit(undefined)}/>}
    {removing && <ConfirmationDialog title="Remove task?" confirmLabel={deletion.busy?"Removing…":"Remove"}
      onClose={()=>{if (!deletion.busy) remove(undefined);}}
      onConfirm={()=>void deletion.run(removing,intent=>repo.archive("tasks",removing,intent),"Task removed",()=>remove(undefined))}>
      {deletion.error && <p role="alert" className="text-error">{deletion.error}</p>}
      <p>This removes “{removing.title}” from your list.</p>
    </ConfirmationDialog>}
  </section>;
}
