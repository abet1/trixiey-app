"use client";

import { Plus, Trash2, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { dateText, iso, isLate, subject } from "@/domain/planner";
import type { Task, Entity, Priority } from "@/domain/repository";
import { Notebook } from "./meadow";
import { useWorkspace } from "@/client/workspace";
import { BottomSheet, Button, Checkbox, ConfirmationDialog, EmptyState, IconButton, Input, ProgressBar, Select, Tabs, TextArea } from "./ui";

export function SubjectOptions({empty="No subject"}: {empty?:string}) {
  const {data} = useWorkspace();
  return <>
    <option value="">{empty}</option>
    {data.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
  </>;
}

function TaskEditor({item,close}: {item?:Entity<"tasks">;close:()=>void}) {
  const {day,repo,commit} = useWorkspace();
  const [error,setError] = useState("");
  const [subtasks,setSubtasks] = useState(item?.subtasks ?? []);
  const [draft,setDraft] = useState("");
  const newSubtask = () => ({id:crypto.randomUUID(),title:draft.trim(),completedAt:null});
  function append() {
    if (draft.trim()) setSubtasks([...subtasks,newSubtask()]);
    setDraft("");
  }
  return <BottomSheet title={item ? "Edit task":"Add task"} onClose={close}>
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
        subtasks:draft.trim() ? [...subtasks,newSubtask()] : subtasks,completedAt:item?.completedAt ?? null,
      };
      commit(repo.save("tasks",task,item),item ? "Task updated":"Task added");
      close();
    }}>
      <Input name="title" label="Task name" maxLength={160} defaultValue={item?.title}/>
      <div className="pair">
        <Input name="date" type="date" label="Due date" defaultValue={item ? item.dueDate ?? "" : iso(day)}/>
        <Input name="time" type="time" label="Due time" defaultValue={item?.dueTime ?? ""}/>
      </div>
      <Select name="subject" label="Subject" defaultValue={item?.subjectId ?? ""}><SubjectOptions/></Select>
      <Select name="priority" label="Priority" defaultValue={item?.priority ?? "normal"}>
        <option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option>
      </Select>
      <TextArea name="notes" label="Notes (optional)" rows={2} maxLength={4000} defaultValue={item?.notes}/>
      <div>
        {subtasks.map(sub => <div key={sub.id} className="row">
          <Checkbox label={sub.title} checked={!!sub.completedAt} onChange={() => {
            const stamp = new Date().toISOString();
            setSubtasks(subtasks.map(s => s.id===sub.id ? {...s,completedAt:s.completedAt?null:stamp} : s));
          }}/>
          <IconButton label={"Remove subtask "+sub.title} onClick={() => setSubtasks(subtasks.filter(s => s.id!==sub.id))}><X size={18}/></IconButton>
        </div>)}
        <div className="flex items-end gap-1">
          <Input label="Subtasks" placeholder="Add a step" value={draft} maxLength={160} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {if (e.key==="Enter") {e.preventDefault();append();}}}/>
          <IconButton label="Add subtask" onClick={append}><Plus/></IconButton>
        </div>
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      <Button type="submit">{item ? "Save changes" : "Add task"}</Button>
    </form>
  </BottomSheet>;
}

const rank = { high:0,normal:1,low:2 };
export function TaskSection({compact=false}: {compact?:boolean}) {
  const {data,repo,commit,day,today,clock} = useWorkspace();
  const [editor,edit] = useState<Entity<"tasks"> | "new">();
  const [removing,remove] = useState<Entity<"tasks">>();
  const [query,search] = useState("");
  const [course,filterCourse] = useState("");
  const [priority,filterPriority] = useState("");
  const [due,filterDue] = useState("");
  const [sort,order] = useState("Deadline");
  const [filters,show] = useState(false);
  const late = (task:Task) => isLate(task,today,clock);
  const visible = data.tasks.filter(t => compact ? t.dueDate===iso(day) :
    (!course || course===t.subjectId) && (!priority || priority===t.priority) &&
    (!due || (due==="Overdue" ? late(t) : due==="Undated" ? !t.dueDate : t.dueDate===iso(today))) &&
    (t.title+" "+t.notes).toLowerCase().includes(query.trim().toLowerCase()));
  const deadline = (task:Task) => (task.dueDate || "9999-12-31")+(task.dueTime || "24:00");
  visible.sort((a,b) => (sort==="Priority" ? rank[a.priority]-rank[b.priority] :
    sort==="Newest" ? b.createdAt.localeCompare(a.createdAt) : deadline(a).localeCompare(deadline(b))) || a.id.localeCompare(b.id));
  const done = visible.filter(t=>t.completedAt).length;
  const filtered = query || course || priority || due;

  function list(filter:"All"|"Open"|"Done") {
    const entries = visible.filter(t => filter==="All" || !!t.completedAt===(filter==="Done"));
    return entries.length ? <ul className="divide-y divide-line">
      {entries.map(item => {
        const course = subject(data,item.subjectId);
        const steps = item.subtasks.length;
        const completed = item.subtasks.filter(s=>s.completedAt).length;
        return <li key={item.id} className="task-line">
          <Checkbox aria-label={item.title} label="" checked={!!item.completedAt} onChange={() =>
            commit(repo.save("tasks",{...item,completedAt:item.completedAt?null:new Date().toISOString()},item))}/>
          <button className="min-w-0 py-2 text-left" aria-label={"Edit "+item.title} aria-haspopup="dialog" onClick={()=>edit(item)}>
            <span className={item.completedAt?"text-muted line-through":"font-extrabold"}>{item.title}</span>
            <span className="meta block">
              {late(item) && <strong className="text-error">Overdue · </strong>}
              {[course?.name,!compact && item.dueDate && dateText(item.dueDate),item.dueTime,
                steps ? completed+"/"+steps+" steps":null].filter(Boolean).join(" · ")}
            </span>
            {!compact && item.notes && <span className="meta block truncate">{item.notes}</span>}
          </button>
          {(!compact || item.priority==="high") && <span className={"priority "+item.priority}>{item.priority}</span>}
          <IconButton label={"Remove "+item.title} aria-haspopup="dialog" onClick={()=>remove(item)}><Trash2 size={17}/></IconButton>
        </li>;
      })}
    </ul> : <EmptyState art={<Notebook/>} title={filtered ? "No matches" : filter==="Done" ? "No completed tasks yet" : filter==="Open" ? "All caught up" : "No tasks yet"}>
      {filtered ? "Try clearing your filters." : "Add a little something to get started."}
    </EmptyState>;
  }
  return <section aria-label="Task list">
    <div className="row mb-3">
      {compact ? <h2 className="section-title">{day===today ? "Today’s tasks":"Tasks · "+dateText(iso(day))}</h2> : <h1>Tasks</h1>}
      <Button variant="quiet" aria-haspopup="dialog" onClick={()=>edit("new")}><Plus size={18}/>Add task</Button>
    </div>
    {!compact && <div className="mb-4 grid gap-3">
      <div className="flex items-center gap-2">
        <input type="search" aria-label="Search tasks" placeholder="Search tasks and notes" value={query} onChange={e=>search(e.target.value)}/>
        <IconButton label="Filters and sorting" aria-expanded={filters} onClick={()=>show(!filters)}><SlidersHorizontal/></IconButton>
      </div>
      {filters && <div className="pair">
        <Select label="Subject" value={course} onChange={e=>filterCourse(e.target.value)}><SubjectOptions empty="All subjects"/></Select>
        <Select label="Priority" value={priority} onChange={e=>filterPriority(e.target.value)}>
          <option value="">All priorities</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option>
        </Select>
        <Select label="Due" value={due} onChange={e=>filterDue(e.target.value)}>
          <option value="">Any date</option><option>Today</option><option>Overdue</option><option>Undated</option>
        </Select>
        <Select label="Sort by" value={sort} onChange={e=>order(e.target.value)}><option>Deadline</option><option>Priority</option><option>Newest</option></Select>
      </div>}
      {filtered && <Button variant="quiet" onClick={()=>{search("");filterCourse("");filterPriority("");filterDue("");}}>Clear filters</Button>}
    </div>}
    {!!visible.length && <div className="mb-2 flex items-center gap-4 text-meta font-bold">
      <ProgressBar label="Tasks complete" value={done} max={visible.length}/>
      <span className="shrink-0">{done} of {visible.length} done</span>
    </div>}
    {compact ? list("All") : <Tabs label="Filter tasks" items={(
      ["All","Open","Done"] as const).map(label=>({label,panel:list(label)}))}/>}
    {editor && <TaskEditor item={editor==="new"?undefined:editor} close={()=>edit(undefined)}/>}
    {removing && <ConfirmationDialog title="Remove task?" confirmLabel="Remove" onClose={()=>remove(undefined)}
      onConfirm={()=>{commit(repo.archive("tasks",removing),"Task removed");remove(undefined);}}>
      <p>This removes “{removing.title}” from your list.</p>
    </ConfirmationDialog>}
  </section>;
}
