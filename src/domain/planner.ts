import { civilDay, formatDay, offset, weekOf } from "./days";
import type { Snapshot, Task } from "./repository";

export const iso = (day: number) => new Date(day).toISOString().slice(0,10);
export const dateText = (date: string) => formatDay(Date.parse(date), {month:"short",day:"numeric"});
export const when = (date: string, today: number) => {
  const days = (Date.parse(date) - today) / 86400000;
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : days > 1 ? days+" days" : dateText(date);
};
export const weekdays = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
export const colors = ["sage","lavender","peach","petal","butter"];
export const subject = (data: Snapshot, id: string | null) => data.subjects.find(s => s.id === id);

export function isLate(task: Task, today: number, clock: string) {
  return !task.completedAt && !!task.dueDate && (task.dueDate < iso(today) ||
    (task.dueDate === iso(today) && !!task.dueTime && task.dueTime <= clock));
}
export function dayPlan(data: Snapshot, day: number) {
  const date = iso(day);
  const classes = data.schedules.flatMap(slot => {
    const course = subject(data,slot.subjectId);
    const term = data.semesters.find(t => t.id === course?.semesterId);
    if (!course || !term || date < term.startDate || date > term.endDate ||
        slot.weekday !== (new Date(day).getUTCDay() || 7)) return [];
    return [{...slot, course}];
  }).sort((a,b) => a.startTime.localeCompare(b.startTime));
  const events = data.events.filter(e => e.startDate <= date && date <= e.endDate)
    .sort((a,b) => (a.startTime || "").localeCompare(b.startTime || ""));
  const tasks = data.tasks.filter(t => t.dueDate === date);
  return { classes, events, tasks };
}

export function activity(data: Snapshot, today: number, zone: string) {
  const week = weekOf(today, data.settings[0].sunday);
  const sessions = data.sessions.filter(s => s.phase === "focus");
  const minutes = (days: number[]) => sessions.reduce((sum,s) =>
    sum + (days.includes(civilDay(new Date(s.endedAt),zone)) ? s.activeMs / 60000 : 0), 0);
  const done = data.tasks.filter(t => t.completedAt && week.includes(civilDay(new Date(t.completedAt),zone))).length;
  return { count: sessions.length, todayMin: minutes([today]), weekMin: minutes(week), done };
}
export const nextWeek = (day: number) => Array.from({length:7}, (_,i) => offset(day,i));
