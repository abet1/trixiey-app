import { expect, it } from "vitest";
import { fictionalWorkspace } from "../fixtures/prototype";
import {flowersFor} from "@/domain/study";
import { dayPlan, isLate } from "@/domain/planner";
import { civilDay, offset } from "@/domain/days";

const zone = "Asia/Manila";
const now = new Date("2030-01-22T08:00:00Z");
const today = civilDay(now,zone);
const demo = () => fictionalWorkspace(now,zone,"Sample");

it("projects the same records into classes and tasks",async()=>{
  const repo = await demo();
  const plan = dayPlan(repo.snapshot(),today);
  expect(plan.classes).toHaveLength(2);
  expect(dayPlan(repo.snapshot(),offset(today,70)).classes).toHaveLength(0);
  expect(plan.tasks).toHaveLength(3);
  const task = plan.tasks[0];
  expect(isLate(task,today,"16:59")).toBe(false);
  expect(isLate(task,today,"17:00")).toBe(true);
  const updated = await repo.save("tasks",{...task,completedAt:now.toISOString()},task);
  expect(isLate(updated,today,"17:01")).toBe(false);
  expect(dayPlan(repo.snapshot(),today).tasks.filter(t=>t.completedAt).length).toBe(2);
  await expect(repo.archive("tasks",task)).rejects.toThrow("Outdated");
  await repo.archive("tasks",updated);
  expect(await repo.get("tasks",task.id)).toBeUndefined();
  expect(dayPlan(repo.snapshot(),today).tasks).toHaveLength(2);
});

it("isolates each prototype instance and keeps history after archiving",async()=>{
  const repo = await demo();
  const course=repo.snapshot().subjects[0];
  await repo.archive("subjects",course);
  expect(repo.snapshot().sessions.some(s=>s.subjectId===course.id)).toBe(true);
  expect(repo.snapshot().schedules.some(s=>s.subjectId===course.id)).toBe(false);
  await repo.archive("events",repo.snapshot().events[0]);
  expect(await repo.list("events")).toHaveLength(1);
  expect(await (await demo()).list("events")).toHaveLength(2);
});

it("counts focus completions but not breaks",async()=>{
  const repo = await demo();
  const session = {taskId:null,cycleIndex:1,plannedSeconds:60,outcome:"completed" as const,
    segments:[[new Date(+now-60000).toISOString(),now.toISOString()] as [string,string]],subjectId:null,activeMs:60000,endedAt:now.toISOString()};
  await repo.save("sessions",{...session,phase:"short"});
  expect(flowersFor(repo.snapshot().sessions).length).toBe(5);
  await repo.save("sessions",{...session,phase:"focus"});
  expect(flowersFor(repo.snapshot().sessions)).toHaveLength(6);
});
