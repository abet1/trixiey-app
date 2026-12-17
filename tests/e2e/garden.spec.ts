import {expect,type Page} from "@playwright/test";
import {test} from "../fixtures/planner";
import {fictionalWorkspace} from "../fixtures/prototype";

const fixed=new Date("2026-01-07T04:00:00.000Z");
test.use({viewport:{width:390,height:844},timezoneId:"America/Los_Angeles"});

async function garden(page:Page,count:number) {
  await page.clock.setFixedTime(fixed);
  const base=(await fictionalWorkspace(fixed,"Asia/Manila","Sample")).snapshot();
  const sessions=Array.from({length:count},(_,i)=>{
    const finish=fixed.getTime()-i*1800000;
    const endedAt=new Date(finish).toISOString();
    return {...base.sessions[0],id:crypto.randomUUID(),subjectId:i%3?base.subjects[i%2].id:null,endedAt,
      segments:[[new Date(finish-1500000).toISOString(),endedAt]]};
  });
  const tasks=Array.from({length:count?25:0},(_,i)=>({...base.tasks[0],title:"Example "+i,id:crypto.randomUUID(),
    completedAt:fixed.toISOString()}));
  const data={...base,sessions:[...sessions,...sessions],tasks,
    settings:[{...base.settings[0],sunday:true}]};
  await page.route("**/api/v1/workspace",route=>route.fulfill({json:{data,zone:"Asia/Manila",
    csrf:"test",timerOwner:"development.fixture"}}));
  await page.goto("/garden");
  await expect(page.getByRole("heading",{name:"My Little Garden"})).toBeVisible();
}

test("an empty garden invites a first focus without inventing study time",async({page},info)=>{
  await page.setViewportSize({width:320,height:740});
  await garden(page,0);
  await expect(page.getByText("0 flowers from 0 focus sessions.")).toBeVisible();
  await expect(page.locator("[data-bloom]")).toHaveCount(0);
  await expect(page.getByText("0 of 7 earned")).toBeVisible();
  await expect(page.getByText("No study time recorded for this period.")).toBeVisible();
  await expect(page.locator(".study-totals")).toContainText("0 min");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:"out/phase08/empty-"+info.project.name+".png",animations:"disabled"});
  await page.getByRole("link",{name:"Start focus"}).click();
  await expect(page.getByRole("timer")).toBeVisible();
});

test("large gardens use stable bounded plots and subject and day totals agree with Home",async({page},info)=>{
  await garden(page,60);
  const plot=page.locator("[data-bloom]");
  await expect(plot).toHaveCount(10);
  await expect(page.getByText("60 flowers from 60 focus sessions.")).toBeVisible();
  await expect(page.getByText("7 of 7 earned")).toBeVisible();
  await expect(page.getByText("Plot 6 of 6")).toBeVisible();
  const ids=()=>plot.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("data-bloom")));
  const latest=await ids();
  await page.getByRole("button",{name:"Previous plot"}).click();
  await expect(page.getByText("Plot 5 of 6")).toBeVisible();
  expect(await ids()).not.toEqual(latest);
  await page.reload();
  await expect(plot).toHaveCount(10);
  expect(await ids()).toEqual(latest);
  await expect(page.getByText("Unassigned",{exact:true})).toBeVisible();
  await expect(page.locator(".study-totals")).toContainText("25h");
  await expect(page.getByRole("button",{name:/Wednesday, January 7.*10h.*25 sessions.*25 tasks/})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:/Monday, January 5/}).click();
  await page.getByRole("group",{name:"Subject breakdown period"}).getByRole("button",{name:"Jan 5"}).click();
  await expect(page.getByText("No study time recorded for this period.")).toBeVisible();
  await page.getByRole("button",{name:"Previous study week"}).click();
  await expect(page.getByText(/A quiet week/)).toBeVisible();
  await expect(page.getByText("7 of 7 earned")).toBeVisible();
  await page.getByRole("button",{name:"Today",exact:true}).click();
  await page.getByRole("link",{name:"Home",exact:true}).click();
  await expect(page.getByRole("link",{name:/10h focused.*25 sessions.*25 tasks finished/})).toBeVisible();
  await page.goto("/garden");
  await expect(plot).toHaveCount(10);
  await page.screenshot({path:"out/phase08/full-"+info.project.name+".png",animations:"disabled"});
  await page.locator("#activity").scrollIntoViewIfNeeded();
  await page.locator("#activity").screenshot({path:"out/phase08/study-"+info.project.name+".png",animations:"disabled"});
  await page.locator("section[aria-labelledby=badges]").screenshot({path:"out/phase08/badges-"+info.project.name+".png",animations:"disabled"});
});

test("flower journal and achievements have text alternatives",async({page},info)=>{
  await garden(page,5);
  await expect(page.getByText("3 of 7 earned")).toBeVisible();
  await page.screenshot({path:"out/phase08/garden-"+info.project.name+".png",animations:"disabled"});
  await page.getByText(/Flower journal/).click();
  await expect(page.getByText(/#1 Daisy/)).toBeVisible();
  await expect(page.getByText(/#5 Tulip/)).toBeVisible();
  await page.getByRole("button",{name:/First Bloom/}).click();
  await expect(page.getByRole("dialog")).toContainText("Your first daisy");
});
