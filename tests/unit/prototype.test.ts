import { expect, it } from "vitest";
import { fictionalWorkspace } from "../fixtures/prototype";
import { activity, dayPlan, isLate } from "@/domain/planner";
import { civilDay, offset } from "@/domain/days";

const zone = "Asia/Manila";
const now = new Date("2030-01-22T08:00:00Z");
const today = civilDay(now,zone);
const demo = () => fictionalWorkspace(now,zone,"Sample");

it("projects the same records into classes, tasks and activity",async()=>{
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
  expect(activity(repo.snapshot(),today,zone).done).toBe(2);
  await expect(repo.archive("tasks",task)).rejects.toThrow("Outdated");
  await repo.archive("tasks",updated);
  expect(await repo.get("tasks",task.id)).toBeUndefined();
  expect(dayPlan(repo.snapshot(),today).tasks).toHaveLength(2);
});

it("isolates each prototype instance and protects linked subjects",async()=>{
  const repo = await demo();
  await expect(repo.archive("subjects",repo.snapshot().subjects[0])).rejects.toThrow();
  await repo.archive("events",repo.snapshot().events[0]);
  expect(await repo.list("events")).toHaveLength(1);
  expect(await (await demo()).list("events")).toHaveLength(2);
});

it("counts focus completions but not breaks",async()=>{
  const repo = await demo();
  const session = {subjectId:null,activeMs:60000,endedAt:now.toISOString()};
  await repo.save("sessions",{...session,phase:"short"});
  expect(activity(repo.snapshot(),today,zone).count).toBe(5);
  await repo.save("sessions",{...session,phase:"focus"});
  expect(activity(repo.snapshot(),today,zone)).toMatchObject({count:6,todayMin:26});
});
