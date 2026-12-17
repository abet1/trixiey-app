import { expect, type Page } from "@playwright/test";
import { test } from "../fixtures/planner";

test.use({viewport:{width:390,height:844}});
test.setTimeout(90000);
const button = (p:Page,name:string) => p.getByRole("button",{name,exact:true});
const go = (p:Page,name:string) => p.getByRole("navigation").getByRole("link",{name}).click();

test("tasks update Home, filters, calendar and the reminder list",async({page})=>{
  await page.goto("/");
  await expect(page.getByText("Fictional data")).toHaveCount(0);
  await button(page,"Edit Review working memory").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task name").fill("Practice recall");
  await dialog.getByLabel("Subtasks").fill("Write five questions");
  await button(page,"Add subtask").click();
  await button(page,"Save changes").click();
  await go(page,"Tasks");
  await button(page,"Filters and sorting").click();
  await page.getByLabel("Priority",{exact:true}).selectOption("high");
  await page.getByLabel("Sort by").selectOption("Priority");
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await expect(button(page,"Edit Practice recall")).toContainText("1/3 steps");
  await page.getByRole("checkbox",{name:"Practice recall"}).click();
  await expect(page.getByRole("checkbox",{name:"Practice recall"})).toBeChecked();
  await go(page,"Calendar");
  await expect(page.getByRole("checkbox",{name:"Practice recall"})).toBeChecked();
  await go(page,"Home");
  await expect(page.getByText("2 of 3 done",{exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"2 of 3 done today"})).toBeVisible();
  await button(page,"Notifications").click();
  await expect(dialog).not.toContainText("Practice recall");
  await button(page,"Close").click();
  await page.reload();
  await expect(button(page,"Edit Practice recall")).toBeVisible();
});

test("create, rename and delete an exam across views",async({page})=>{
  await page.goto("/calendar");
  const dialog = page.getByRole("dialog");
  await button(page,"Add event").click();
  await dialog.getByLabel("Event name").fill("Mock exam");
  await dialog.getByLabel("Type").selectOption("exam");
  await dialog.getByRole("button",{name:"Add event"}).click();
  await page.getByRole("tab",{name:"Week"}).click();
  await page.getByRole("button",{name:/Mock exam/}).click();
  await dialog.getByLabel("Event name").fill("Revised exam");
  await button(page,"Save changes").click();
  await page.getByRole("tab",{name:"Agenda"}).click();
  await expect(page.getByRole("tabpanel")).toContainText("Revised exam");
  await go(page,"Home");
  await expect(page.getByRole("link",{name:/Revised exam/})).toContainText("Today");
  await page.getByRole("button",{name:/Revised exam/}).click();
  await button(page,"Delete event").click();
  await button(page,"Delete").click();
  await expect(page.getByText("Revised exam")).toHaveCount(0);
  await expect(page.getByText("Statistics midterm")).toBeVisible();
});

test("academic setup flows through to Home",async({page})=>{
  await page.goto("/settings");
  await page.getByRole("link",{name:"Semester management"}).click();
  await button(page,"Add semester").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name",{exact:true}).fill("Practice term");
  await dialog.getByLabel("End date").fill("2099-01-01");
  await button(page,"Save semester").click();
  await page.getByLabel("Active semester").selectOption({label:"Practice term"});
  await page.getByRole("link",{name:"Subjects"}).click();
  await button(page,"Add subject").click();
  await dialog.getByLabel("Name",{exact:true}).fill("Behavior lab");
  await button(page,"Save subject").click();
  await page.getByRole("link",{name:"Class schedule"}).click();
  await button(page,"Add class").click();
  await dialog.getByLabel("Subject").selectOption({label:"Behavior lab"});
  await dialog.getByLabel("Start time").fill("16:00");
  await dialog.getByLabel("End time").fill("17:00");
  await button(page,"Save class").click();
  await expect(dialog).toHaveCount(0);
  await go(page,"Home");
  await expect(page.getByRole("heading",{name:"Today’s schedule"})).toBeVisible();
  await expect(page.getByRole("link",{name:/Behavior lab/})).toBeVisible();
});

test("one completed focus earns one flower and a break earns none",async({page})=>{
  await page.clock.install();
  await page.goto("/focus");
  await button(page,"Duration settings").click();
  await page.getByLabel("Focus (minutes)").fill("1");
  await page.getByLabel("Short break (minutes)").fill("1");
  await button(page,"Save durations").click();
  await page.getByLabel("Study subject").selectOption({label:"Research Methods"});
  await button(page,"Start").click();
  await go(page,"Garden");
  await page.clock.fastForward(61000);
  await expect(page.getByText("6 flowers from 6 focus sessions.")).toBeVisible();
  await go(page,"Focus");
  await expect(button(page,"Short break")).toHaveAttribute("aria-pressed","true");
  await button(page,"Start").click();
  await page.clock.fastForward(61000);
  await expect(button(page,"Focus")).toHaveAttribute("aria-pressed","true");
  await go(page,"Garden");
  await expect(page.getByText("6 flowers from 6 focus sessions.")).toBeVisible();
});

test("settings links reach all secondary screens", async({page},info)=>{
  await page.goto("/");
  for (const entry of ["Subjects","Class schedule","Semester management","Letters","Notifications","Settings","About Bloom"]) {
    await button(page,"Settings").click();
    await page.getByRole("dialog").getByRole("link",{name:entry,exact:true}).click();
    await expect(page.locator("h1")).toHaveText(entry==="Semester management"?"Semesters":entry);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
    if (process.env.BLOOM_SCREENSHOTS && info.project.name==="chromium") {
      await page.screenshot({path:"out/phase03/390-"+entry.replaceAll(" ","-")+".png"});
    }
    if(entry==="Letters"){
      await page.getByRole("button",{name:/busy morning/}).click();
      await expect(page.getByRole("dialog")).toContainText("Take a breath");
      await button(page,"Close").click();
    }
  }
});
