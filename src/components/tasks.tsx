"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { formatDay } from "@/domain/days";
import { Notebook } from "./meadow";
import { useWorkspace } from "./shell";
import { BottomSheet, Button, Checkbox, ConfirmationDialog, EmptyState, IconButton, Input, ProgressBar, Tabs, TextArea } from "./ui";

export function TaskSection({ compact = false }: { compact?: boolean }) {
  const { tasks, setTasks, notify, day, today } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string>();
  const visible = tasks.filter(task => !compact || task.day === day);
  const done = visible.filter(t => t.done).length;
  const dateLabel = (value: number) => formatDay(value, {month:"short",day:"numeric", year:"numeric"});

  function list(filter: "All" | "Open" | "Done") {
    const entries = visible.filter(t => filter === "All" || t.done === (filter === "Done"));
    return entries.length ? <ul className="divide-y divide-line">
      {entries.map(item => <li key={item.id} className="flex items-start justify-between gap-2 py-2">
        <Checkbox checked={item.done} onChange={() => {
          setTasks(current => current.map(t => t.id === item.id ? {...t, done: !t.done} : t));
        }} label={<>
          <span className={item.done ? "text-muted line-through" : "font-bold"}>{item.title}</span>
          {item.notes && <span className="block text-meta text-muted">{item.notes}</span>}
          {!compact && <span className="block text-meta text-muted">{dateLabel(item.day)}</span>}
        </>}/>
        <IconButton label={`Remove ${item.title}`} aria-haspopup="dialog" onClick={() => setRemoving(item.id)}><Trash2 size={18}/></IconButton>
      </li>)}
    </ul> : <EmptyState art={<Notebook/>} title={
      filter === "Done" ? "No completed tasks yet" : filter === "Open" ? "All caught up" :
      compact && day === today ? "No tasks for today" : "No tasks yet"}>
      {filter === "All" ? "Add a little something to get started." : "You can find every task under All."}
    </EmptyState>;
  }

  return <section aria-label="Task list">
    <div className="row mb-3">
      {compact ? <h2 className="section-title">{day === today ? "Today’s tasks" : "Tasks · " + dateLabel(day)}</h2> : <h1>Tasks</h1>}
      <Button variant="quiet" aria-haspopup="dialog" onClick={() => {setError(""); setAdding(true);}}>
        <Plus size={19} aria-hidden/>Add task
      </Button>
    </div>
    {visible.length > 0 && <div className="mb-3 flex items-center gap-4 text-meta font-bold">
      <ProgressBar label="Tasks complete" value={done} max={visible.length}/>
      <span className="shrink-0">{done} of {visible.length} done</span>
    </div>}
    {compact ? list("All") : <Tabs label="Filter tasks" items={(
      ["All","Open","Done"] as const).map(label => ({label, panel: list(label)}))}/>}
    {adding && <BottomSheet title="Add task" onClose={() => setAdding(false)}>
      <form className="grid gap-4" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const title = String(data.get("title")).trim();
        if (!title) return setError("Give your task a name.");
        const task = { id: crypto.randomUUID(), title, notes: String(data.get("notes")).trim(), day, done: false };
        setTasks(current => [...current, task]);
        setAdding(false);
        notify("Task added");
      }}>
        <Input name="title" label="Task name" maxLength={160} error={error} onChange={() => setError("")}/>
        <TextArea name="notes" label="Notes (optional)" maxLength={4000} rows={2}/>
        <p className="text-meta text-muted">For {dateLabel(day)}. This preview clears on reload.</p>
        <Button type="submit">Add task</Button>
      </form>
    </BottomSheet>}
    {removing && <ConfirmationDialog title="Remove task?" confirmLabel="Remove" onClose={() => setRemoving(undefined)}
      onConfirm={() => {
        setTasks(current => current.filter(t => t.id !== removing));
        setRemoving(undefined);
        notify("Task removed");
      }}>
      <p>This removes “{tasks.find(t => t.id === removing)?.title}” from your list.</p>
    </ConfirmationDialog>}
  </section>;
}
