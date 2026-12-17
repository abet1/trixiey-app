import { formatDay, offset } from "./days";
import type { AcademicEvent, Entity, Priority, Snapshot, Task } from "./repository";
import {occurrences} from "./recurrence";

export const iso = (day: number) => new Date(day).toISOString().slice(0,10);
export const dateText = (date: string) => formatDay(Date.parse(date), {month:"short",day:"numeric"});
export const when = (date: string, today: number) => {
  const days = (Date.parse(date) - today) / 86400000;
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : days > 1 ? days+" days" : dateText(date);
};
export const weekdays = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
export const colors = ["sage","lavender","peach","petal","butter"];
export const subject = (data: Snapshot, id: string | null) =>
  data.subjects.find(s=>s.id===id)??data.pastSubjects?.find(s=>s.id===id);

export function isLate(task: Task, today: number, clock: string) {
  return !task.completedAt && !!task.dueDate && (task.dueDate < iso(today) ||
    (task.dueDate === iso(today) && !!task.dueTime && task.dueTime <= clock));
}
export const eventTypes={event:"Event",exam:"Exam",break:"Semester break",countdown:"Countdown"};

export function eventStatus(event:AcademicEvent,today:number,clock:string) {
  const date=iso(today);
  if (event.endDate<date) return "Past";
  if (event.endDate===date && event.endTime && event.endTime<=clock) return "Ended today";
  if (event.startDate<date || (event.startDate===date && event.startTime && event.startTime<=clock))
    return "In progress";
  return when(event.startDate,today);
}

export function deadlineStatus(task:Task,today:number,clock:string) {
  if (task.completedAt) return "Completed";
  if (!task.dueDate) return "No deadline";
  if (isLate(task,today,clock)) return "Overdue";
  return when(task.dueDate,today);
}

const rank:Record<Priority,number>={urgent:0,high:1,normal:2,low:3};
export const taskViews=["All","Today","Upcoming","Overdue","Open","Completed"] as const;
export type TaskView=typeof taskViews[number];
export type TaskSort="Deadline"|"Priority"|"Newest";
export function taskOrder(sort:TaskSort) {
  const deadline=(task:Task)=>(task.dueDate??"~")+(task.dueTime??"24:00");
  return (a:Entity<"tasks">,b:Entity<"tasks">)=>{
    const due=deadline(a).localeCompare(deadline(b));
    const priority=rank[a.priority]-rank[b.priority];
    const dated=Number(!a.dueDate)-Number(!b.dueDate);
    const order=sort==="Newest"?b.createdAt.localeCompare(a.createdAt):
      sort==="Priority"?priority||dated||due:dated||due||priority;
    return order||a.id.localeCompare(b.id);
  };
}

export function taskMatches(task:Task,view:TaskView,today:number,clock:string) {
  switch(view) {
    case "Today":return task.dueDate===iso(today);
    case "Upcoming":return !task.completedAt && !!task.dueDate && task.dueDate>iso(today);
    case "Overdue":return isLate(task,today,clock);
    case "Completed":return !!task.completedAt;
    case "Open":return !task.completedAt;
    case "All":return true;
  }
}

// Calendar dates are civil days. Timed spans have an exclusive end instant.
export function dayPlan(data: Snapshot, day: number) {
  const date = iso(day);
  const classes = occurrences(data,day,offset(day,1));
  const events = data.events.filter(e => e.startDate<=date &&
    (date<e.endDate || (date===e.endDate && e.endTime!=="00:00")));
  const tasks=data.tasks.filter(t=>t.dueDate===date).sort(taskOrder("Deadline"));
  const entries=[
    ...classes.map(c=>({type:"class" as const,key:c.key,record:c,title:c.course.name,time:c.startTime,color:c.course.color})),
    ...events.map(e=>({type:"event" as const,key:"event/"+e.id,record:e,title:e.title,color:e.color,
      time:e.startDate===date?e.startTime:e.allDay?null:"00:00"})),
    ...tasks.map(t=>({type:"task" as const,key:"task/"+t.id,record:t,title:t.title,time:t.dueTime,
      color:subject(data,t.subjectId)?.color??"sage"})),
  ].sort((a,b)=>(a.time??"").localeCompare(b.time??"")||a.key.localeCompare(b.key));
  return { classes, events, tasks, entries };
}

export function milestones(data:Snapshot,today:number,clock:string) {
  const events=data.events.filter(e=>e.kind!=="event").map(event=>({
    event,status:eventStatus(event,today,clock),
  })).filter(m=>m.status!=="Past" && m.status!=="Ended today")
    .sort((a,b)=>(a.event.startDate+(a.event.startTime??"")).localeCompare(b.event.startDate+(b.event.startTime??"")));
  const tasks=data.tasks.filter(t=>t.dueDate && !t.completedAt).sort(taskOrder("Deadline"));
  return {events,overdue:tasks.filter(t=>isLate(t,today,clock)),
    upcoming:tasks.filter(t=>t.dueDate!>iso(today))};
}

export {activity} from "./study";
export const nextWeek = (day: number) => Array.from({length:7}, (_,i) => offset(day,i));
