import {expect} from "@playwright/test";
import {test} from "../fixtures/planner";
import {civilDay,offset} from "@/domain/days";
import {iso} from "@/domain/planner";

test.use({viewport:{width:320,height:700},timezoneId:"America/Los_Angeles"});
test.setTimeout(90000);
const date=(days:number)=>iso(offset(civilDay(new Date(),"Asia/Manila"),days));

test("all-day break spans dates across month, week, agenda and Home",async({page},info)=>{
  await page.goto("/calendar");
  const dialog=page.getByRole("dialog");
  await page.getByRole("button",{name:"Add event"}).click();
  await dialog.getByLabel("Event name").fill("Reading recess");
  await dialog.getByLabel("Type").selectOption("break");
  await dialog.getByLabel("Color").selectOption("peach");
  await expect(dialog.getByLabel("All day")).toBeChecked();
  await dialog.getByLabel("Ends").fill(date(1));
  await dialog.getByRole("button",{name:"Add event"}).click();
  await expect(dialog).toHaveCount(0);
  const entry=page.getByRole("button",{name:/Reading recess/});
  await expect(entry).toContainText("All day");
  await expect(entry.locator(".dot")).toHaveClass(/peach/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button",{name:"Dismiss"}).click();
  await page.screenshot({animations:"disabled",path:"out/phase06/month-"+info.project.name+".png"});
  await page.getByRole("tab",{name:"Week"}).click();
  await expect(entry).toContainText("Semester break");
  await page.getByRole("tab",{name:"Agenda"}).click();
  const agenda=page.getByRole("tabpanel");
  await expect(agenda.getByText(/Reading recess/)).toHaveCount(2);
  await agenda.getByText(/Reading recess/).last().click();
  await expect(page.locator("button.entry:not(.agenda)").filter({hasText:"Reading recess"})).toBeVisible();
  await page.getByRole("link",{name:"Home",exact:true}).click();
  await expect(page.getByRole("link",{name:/Reading recess/})).toContainText("Today");
});

test("a failed task create retains the draft and retry key, then persists across views and reopens",async({page})=>{
  await page.goto("/");
  const dialog=page.getByRole("dialog");
  const names:string[]=[];
  await page.route("**/api/v1/workspace",async route=>{
    const request=route.request();
    if (request.method()==="POST") {
      if (names.length<2) {
        names.push(request.headers()["idempotency-key"]+":"+request.postDataJSON().id);
        if (names.length===1) return route.fulfill({status:503,json:{error:{code:"TEMPORARY"}}});
      }
    }
    return route.fallback();
  });
  await page.getByRole("button",{name:"Add task"}).click();
  await dialog.getByLabel("Task name").fill("Finish data table");
  await dialog.getByLabel("Priority").selectOption("urgent");
  await dialog.getByLabel("Subtasks").fill("Label columns");
  const save=dialog.getByRole("button",{name:"Add task",exact:true});
  await save.click();
  await expect(dialog.getByRole("alert")).toContainText("Save unconfirmed");
  await expect(dialog.getByLabel("Task name")).toHaveValue("Finish data table");
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(names[0]).toBe(names[1]);
  const check=page.getByRole("checkbox",{name:"Finish data table"});
  await expect(check).toHaveCount(1);
  await page.getByRole("link",{name:"Calendar",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Calendar"})).toBeVisible();
  await check.click();
  await expect(check).toBeChecked();
  await page.getByRole("link",{name:"Tasks",exact:true}).click();
  await page.getByRole("tab",{name:"Completed"}).click();
  await check.click();
  await expect(check).toHaveCount(0);
  await page.getByRole("tab",{name:"Today"}).click();
  await expect(check).not.toBeChecked();
  await page.getByRole("button",{name:"Edit Finish data table"}).click();
  await expect(dialog.getByLabel("Step 1")).toHaveValue("Label columns");
  await dialog.getByRole("button",{name:"Clear deadline"}).click();
  await expect(dialog.getByLabel("Due date")).toHaveValue("");
  await expect(dialog.getByLabel("Due time")).toHaveValue("");
  await expect(dialog.locator("input:invalid")).toHaveCount(0);
  // The save button is below the fold in this 320px sheet. Finish scrolling
  // before clicking and check the actual update sent by the editor.
  const update=dialog.getByRole("button",{name:"Save changes"});
  await update.scrollIntoViewIfNeeded();
  await expect(update).toBeInViewport({ratio:1});
  await update.focus();
  await expect(update).toBeFocused();
  const [response]=await Promise.all([
    page.waitForResponse(response=>response.url().endsWith("/api/v1/workspace") &&
      response.request().method()==="POST" && response.request().postDataJSON().key==="tasks",{timeout:15000}),
    page.keyboard.press("Enter"),
  ]);
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON().fields).toMatchObject({
    title:"Finish data table",dueDate:null,dueTime:null,completed:false,
  });
  await expect(dialog).toHaveCount(0);
  await expect(check).toHaveCount(0);
  await page.getByRole("tab",{name:"All"}).click();
  await expect(check).toHaveCount(1);
  await page.getByRole("link",{name:"Calendar",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Calendar"})).toBeVisible();
  await expect(check).toHaveCount(0);
});

test("a timed task can be cleared repeatedly and saved by tapping Save changes",async({page})=>{
  await page.goto("/tasks");
  await page.getByRole("button",{name:"Edit Review working memory"}).click();
  const dialog=page.getByRole("dialog");
  const due=dialog.getByLabel("Due date");
  const time=dialog.getByLabel("Due time");
  const clear=dialog.getByRole("button",{name:"Clear deadline"});
  await expect(time).toHaveValue("17:00");
  await clear.click();
  await expect(due).toHaveValue("");
  await expect(time).toHaveValue("");
  await due.fill(date(1));
  await time.fill("08:30");
  await clear.click();
  await expect(dialog.locator("input:invalid")).toHaveCount(0);
  await dialog.getByRole("button",{name:"Save changes"}).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await page.getByRole("button",{name:"Edit Review working memory"}).click();
  await expect(due).toHaveValue("");
  await expect(time).toHaveValue("");
});

test("past tasks appear in Overdue and failed completion leaves a task open",async({page},info)=>{
  await page.goto("/tasks");
  await page.getByRole("button",{name:"Add task"}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByLabel("Task name").fill("Past assignment");
  await dialog.getByLabel("Due date").fill(date(-1));
  await dialog.getByRole("button",{name:"Add task"}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("tab",{name:"Overdue"}).click();
  const checkbox=page.getByRole("checkbox",{name:"Past assignment"});
  await expect(checkbox).toBeVisible();
  await page.route("**/api/v1/workspace",route=>route.abort("failed"),{times:2});
  await checkbox.click();
  await expect(page.getByText(/Save unconfirmed/)).toBeVisible();
  await expect(checkbox).not.toBeChecked();
  await checkbox.click();
  await expect(checkbox).toHaveCount(0);
  await page.getByRole("tab",{name:"All"}).click();
  await expect(checkbox).toBeChecked();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button",{name:"Dismiss"}).click();
  await page.screenshot({animations:"disabled",path:"out/phase06/tasks-"+info.project.name+".png"});
});

test("timed custom countdown rejects reversed intervals and stays after failed deletion",async({page})=>{
  await page.goto("/calendar");
  await page.getByRole("button",{name:"Add event"}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByLabel("Event name").fill("Presentation");
  await dialog.getByLabel("Type").selectOption("countdown");
  await dialog.getByLabel("Starts").fill(date(2));
  await dialog.getByLabel("All day").uncheck();
  await dialog.getByLabel("Start time").fill("11:00");
  await dialog.getByRole("button",{name:"Add event"}).click();
  await expect(dialog.getByRole("alert")).toContainText("End must follow");
  await dialog.getByLabel("End time").fill("12:00");
  await dialog.getByRole("button",{name:"Add event"}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("link",{name:"Home",exact:true}).click();
  await expect(page.getByRole("link",{name:/Presentation/})).toContainText("2 days");
  await page.getByRole("button",{name:/Presentation/}).click();
  await dialog.getByRole("button",{name:"Delete event"}).click();
  await page.route("**/api/v1/workspace",route=>route.fulfill({status:503,json:{}}),{times:1});
  const confirm=page.getByRole("button",{name:"Delete",exact:true});
  await confirm.click();
  await expect(page.getByText(/Save unconfirmed/)).toBeVisible();
  await confirm.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Presentation")).toHaveCount(0);
});

test("Manila midnight changes a date-only deadline while the device is still on the previous day",async({page})=>{
  // A past leap day keeps the simulated browser clock before the signed test session expires.
  await page.clock.setFixedTime(new Date("2024-02-29T15:59:00Z"));
  await page.goto("/tasks");
  await page.getByRole("button",{name:"Add task"}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByLabel("Task name").fill("Leap day project");
  await dialog.getByLabel("Due date").fill("2024-02-29");
  await dialog.getByLabel("Subject").selectOption({label:"Research Methods"});
  await dialog.getByRole("button",{name:"Add task"}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("link",{name:"Home",exact:true}).click();
  await page.getByRole("link",{name:"0 of 1 done today"}).click();
  await expect(page.getByRole("tab",{name:"Today"})).toHaveAttribute("aria-selected","true");
  const task=page.getByRole("button",{name:"Edit Leap day project"});
  await expect(task).toContainText("Today");
  await page.clock.setFixedTime(new Date("2024-02-29T16:00:00Z"));
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await expect(task).toHaveCount(0);
  await page.getByRole("tab",{name:"Overdue"}).click();
  await page.getByRole("button",{name:"Filters and sorting"}).click();
  await page.getByLabel("Subject",{exact:true}).selectOption({label:"Research Methods"});
  await page.getByRole("searchbox").fill("LEAP DAY");
  await expect(task).toContainText("Overdue");
  await page.getByLabel("Subject",{exact:true}).selectOption({label:"Psychological Statistics"});
  await expect(task).toHaveCount(0);
  await page.getByRole("button",{name:"Clear filters"}).click();
  await expect(task).toBeVisible();
});

test("month swipe and button navigation agree and preserve vertical scrolling",async({page})=>{
  await page.goto("/calendar");
  const month=page.getByRole("region",{name:"Month",exact:true});
  const heading=month.getByRole("heading");
  const original=await heading.innerText();
  async function drag(x:number,y:number){
    await month.evaluate((node,[x,y])=>{
      for(const [type,props] of [["touchstart",{touches:[{clientX:220,clientY:160}]}],
        ["touchend",{touches:[],changedTouches:[{clientX:x,clientY:y}]}]] as const){
        node.dispatchEvent(Object.assign(new Event(type,{bubbles:true}),props));
      }
    },[x,y]);
  }
  await drag(120,420);
  await expect(heading).toHaveText(original);
  await drag(85,162);
  await expect(heading).not.toHaveText(original);
  await month.getByRole("button",{name:"Previous month"}).click();
  await expect(heading).toHaveText(original);
});

test("weekly classes added and edited in Calendar recur in every view",async({page},info)=>{
  await page.goto("/calendar");
  const tab=(name:string)=>page.getByRole("tab",{name,exact:true});
  await tab("Classes").click();
  await page.getByRole("button",{name:"Add class"}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByLabel("Subject",{exact:true}).selectOption({label:"Cognitive Psychology"});
  await dialog.getByLabel("Start time").fill("17:00");
  await dialog.getByLabel("End time").fill("18:30");
  await dialog.getByLabel("Classroom").fill("Practice studio");
  await dialog.getByRole("button",{name:"Save class"}).click();
  const week=page.getByRole("region",{name:"Weekly timetable"});
  await expect(week.getByText(/Practice studio/)).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:"out/calendar/classes-"+info.project.name+".png",fullPage:true,animations:"disabled"});
  await tab("Month").click();
  await expect(page.getByRole("link",{name:/Practice studio/})).toContainText("17:00");
  await tab("Classes").click();
  await page.getByRole("button",{name:/Practice studio.*Edit weekly series/}).click();
  await dialog.getByLabel("Start time").fill("17:30");
  await dialog.getByRole("button",{name:"Save class"}).click();
  await expect(week.getByText(/17:30/)).toBeVisible();
  await week.getByRole("button",{name:"Next week"}).click();
  await expect(week.getByText(/17:30/)).toBeVisible();
  await tab("Week").click();
  const entry=page.getByRole("link",{name:/Practice studio/});
  await expect(entry).toHaveCount(1);
  await expect(entry).toContainText("17:30");
  await tab("Agenda").click();
  const agenda=page.getByRole("region",{name:"Seven-day agenda"});
  await expect(agenda.getByText(/17:30.*Cognitive Psychology/)).toHaveCount(1);
  await expect(agenda.getByText(/17:00.*Cognitive Psychology/)).toHaveCount(0);
  await page.reload();
  await expect(entry).toContainText("17:30");
});
