import {expect,it} from "vitest";
import {greeting,localClock} from "@/domain/greeting";
import {civilDay} from "@/domain/days";
import {iso} from "@/domain/planner";
import {releasedMessages} from "@/server/repositories/messages";
import type {Row} from "@/server/repositories/schema";

const now="2025-01-01T00:00:00.000Z";
function message(id:string,kind:Row<"Messages">["kind"]="daily",showOn:string|null=null):Row<"Messages"> {
  return {id,kind,showOn,enabled:true,title:null,body:id,archivedAt:null,createdAt:now,updatedAt:now,revision:1,lastMutationId:id};
}

it("rotates one daily by local day ordinal, independent of row order or repeated reads",()=>{
  const pool=[message("b"),message("a"),{...message("c"),enabled:false},{...message("d"),archivedAt:now}];
  const first=releasedMessages(pool,"2026-01-01");
  expect(first).toHaveLength(1);
  expect(first).toEqual(releasedMessages([...pool].reverse(),"2026-01-01"));
  expect(first[0].id).not.toBe(releasedMessages(pool,"2026-01-02")[0].id);
  expect(releasedMessages([],"2026-01-01")).toEqual([]);
});

it("keeps a dedication, reveals letters at local midnight and overrides daily only on the exact date",()=>{
  const rows=[message("regular"),message("always","dedication"),message("early","letter","2025-12-31"),
    message("special","letter","2026-01-02"),message("dated","dated","2026-01-02"),
    {...message("disabled","letter","2025-12-31"),enabled:false}];
  const ids=(when:string,zone="Asia/Manila")=>releasedMessages(rows,iso(civilDay(new Date(when),zone))).map(m=>m.id);
  expect(ids("2026-01-01T15:59:59.999Z")).toEqual(["regular","always","early"]);
  expect(ids("2026-01-01T16:00:00Z")).toEqual(["dated","always","special","early"]);
  expect(ids("2026-01-01T16:00:00Z","America/Los_Angeles")).toEqual(["regular","always","early"]);
  expect(ids("2026-01-02T16:00:00Z")).toEqual(["regular","always","special","early"]);
});

it("greets by profile clock at noon, evening and midnight, with static options",()=>{
  const local=(hour:string,zone="Asia/Manila")=>localClock(new Date("2026-01-01T"+hour+":00Z"),zone);
  const prefs={nickname:"Sample",greeting:"time"} as const;
  expect(greeting(prefs,local("03:59"))).toBe("Good morning, Sample!");
  expect(greeting(prefs,local("04:00"))).toBe("Good afternoon, Sample!");
  expect(greeting(prefs,local("10:00"))).toBe("Good evening, Sample!");
  expect(greeting(prefs,local("10:00","UTC"))).toBe("Good morning, Sample!");
  expect(greeting(prefs,local("16:00"))).toBe("Good morning, Sample!");
  expect(greeting({...prefs,greeting:"hello"},"12:00")).toBe("Hello, Sample!");
  expect(greeting({...prefs,greeting:"welcome"},"12:00")).toBe("Welcome back, Sample!");
});
