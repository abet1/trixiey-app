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
  const data={...base,sessions:[...sessions,...sessions]};
  await page.route("**/api/v1/workspace",route=>route.fulfill({json:{data,zone:"Asia/Manila",
    csrf:"test",timerOwner:"development.fixture"}}));
  await page.goto("/garden");
  await expect(page.getByRole("heading",{name:"My Little Garden"})).toBeVisible();
}

test("an empty garden invites a first focus without inventing study time",async({page},info)=>{
  await page.setViewportSize({width:320,height:740});
  await garden(page,0);
  await expect(page.getByText(/Your first daisy/)).toBeVisible();
  await expect(page.locator("[data-bloom]")).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:"out/garden/empty-"+info.project.name+".png",animations:"disabled"});
  await page.getByRole("link",{name:"Start focus"}).click();
  await expect(page.getByRole("timer")).toBeVisible();
});

test("large gardens use stable bounded plots without activity reports",async({page},info)=>{
  await garden(page,60);
  const plot=page.locator("[data-bloom]");
  await expect(plot).toHaveCount(10);
  await expect(page.getByRole("main")).not.toContainText(/sessions|study time|achievements|flower journal|subject breakdown/i);
  await expect(page.getByText("Plot 6 of 6")).toBeVisible();
  const ids=()=>plot.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("data-bloom")));
  const latest=await ids();
  await page.getByRole("button",{name:"Previous plot"}).click();
  await expect(page.getByText("Plot 5 of 6")).toBeVisible();
  expect(await ids()).not.toEqual(latest);
  await page.reload();
  await expect(plot).toHaveCount(10);
  expect(await ids()).toEqual(latest);
  await page.screenshot({path:"out/garden/full-"+info.project.name+".png",animations:"disabled"});
  await page.getByRole("link",{name:"Home",exact:true}).click();
  await expect(page.locator(".daily-summary")).not.toContainText("focused");
  await page.getByRole("link",{name:"See my flowers"}).click();
  await expect(plot).toHaveCount(10);
});

test("each flower has a text alternative without academic details",async({page},info)=>{
  await garden(page,5);
  const list=page.getByRole("list",{name:"Flowers in this plot"});
  await expect(list.getByRole("listitem")).toHaveText(["Daisy","Daisy","Daisy","Daisy","Tulip"]);
  await expect(page.getByText("A sunny little spot for you, Sample.")).toBeVisible();
  await page.screenshot({path:"out/garden/flowers-"+info.project.name+".png",animations:"disabled"});
});
