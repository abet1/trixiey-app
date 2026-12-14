import { it, expect } from "vitest";
import { civilDay, changeMonth, weekOf } from "@/domain/days";

it("uses midnight in Manila regardless of the host timezone", () => {
  expect(civilDay(new Date("2030-01-01T16:00:00Z"),"Asia/Manila")).toBe(Date.UTC(2030,0,2));
});

it("keeps the selected day within a shorter month", () => {
  expect(changeMonth(Date.UTC(2028,0,31),1)).toBe(Date.UTC(2028,1,29));
});

it("lays out Monday and Sunday weeks across year boundaries", () => {
  expect(weekOf(Date.UTC(2025,0,1),false)[0]).toBe(Date.UTC(2024,11,30));
  expect(weekOf(Date.UTC(2025,0,1),true)[0]).toBe(Date.UTC(2024,11,29));
});
