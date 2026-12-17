import {expect} from "@playwright/test";
import {test} from "../fixtures/planner";

test("edit a subject and archive its active semester without losing history",async({page})=>{
  test.setTimeout(60000);
  await page.setViewportSize({width:320,height:680});
  await page.goto("/subjects");
  await page.getByRole("button",{name:/^Cognitive Psychology/}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByLabel("Name",{exact:true}).fill("Practice course");
  await dialog.getByLabel("Subject notes").fill("Study group");
  await dialog.getByLabel("Color").selectOption("peach");
  await dialog.getByRole("button",{name:"Save subject"}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:/^Practice course/}).click();
  await expect(dialog.getByLabel("Subject notes")).toHaveValue("Study group");
  await dialog.getByRole("button",{name:"Close"}).click();
  await page.getByRole("link",{name:"Semesters"}).click();
  await page.getByRole("button",{name:"Archive Sample semester"}).click();
  await dialog.getByRole("button",{name:"Archive"}).click();
  await expect(page.getByText("Nothing here yet")).toBeVisible();
  await page.getByRole("link",{name:"Focus",exact:true}).click();
  await expect(page.getByText("Practice course",{exact:true}).first()).toBeVisible();
});

test("timetable, list, rescheduling, cancellation and restoration stay in sync with Home",async({page},info)=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:320,height:680});
  await page.goto("/schedule");
  const dialog=page.getByRole("dialog");
  const week=page.getByRole("region",{name:"Weekly timetable"});
  const lesson=week.getByRole("button",{name:/Cognitive Psychology/}).first();
  await expect(lesson).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:"out/phase05/week-"+info.project.name+".png"});
  await week.getByRole("button",{name:"List",exact:true}).click();
  await lesson.click();
  await dialog.getByLabel("Start time").fill("06:00");
  await dialog.getByLabel("End time").fill("07:30");
  await dialog.getByLabel("Classroom").fill("Practice room");
  await dialog.getByRole("button",{name:"Reschedule class"}).click();
  await expect(lesson).toContainText("Practice room");
  await page.getByRole("link",{name:"Home"}).click();
  await expect(page.getByRole("link",{name:/Practice room/})).toBeVisible();
  await page.getByRole("link",{name:/Practice room/}).click();
  await lesson.click();
  await dialog.getByLabel("Change",{exact:true}).selectOption("cancel");
  await dialog.getByRole("button",{name:"Confirm cancellation"}).click();
  await expect(dialog).toHaveCount(0);
  await expect(week.getByText("Practice room")).toHaveCount(0);
  await week.getByText(/Changed classes/).click();
  await week.getByRole("button",{name:/Cancelled/}).click();
  await dialog.getByRole("button",{name:"Restore class"}).click();
  await expect(lesson).toContainText("09:00");
  await expect(week.getByText(/Changed classes/)).toHaveCount(0);
});

test("a schedule warning keeps input and requires confirmation",async({page})=>{
  await page.setViewportSize({width:375,height:740});
  await page.goto("/schedule");
  await page.getByRole("button",{name:"Add class"}).click();
  const form=page.getByRole("dialog");
  await form.getByLabel("Start time").fill("09:10");
  await form.getByLabel("End time").fill("09:00");
  await form.getByRole("button",{name:"Save class"}).click();
  await expect(form.getByRole("alert")).toContainText("after");
  await form.getByLabel("End time").fill("10:00");
  await form.getByLabel("Class type").fill("Studio");
  await form.getByLabel("Class notes").fill("Bring pencils");
  let confirmed=false;
  await page.route("**/api/v1/workspace",async route=>{
    const body=route.request().postDataJSON();
    if (!body.confirmOverlap) return route.fulfill({status:409,json:{error:{code:"OVERLAP",conflict:{
      subjectId:body.fields.subjectId,date:"2030-01-15",startTime:"09:00",endTime:"10:30",
    }}}});
    confirmed=true;
    await route.fallback();
  });
  await form.getByRole("button",{name:"Save class"}).click();
  await expect(form.getByRole("alert")).toContainText("09:00");
  await expect(form.getByLabel("Class notes")).toHaveValue("Bring pencils");
  await form.getByRole("button",{name:"Save anyway"}).click();
  await expect(form).toHaveCount(0);
  expect(confirmed).toBe(true);
  await expect(page.getByText(/Studio/).first()).toBeVisible();
});

test("academic retries preserve both identifiers and dismissing a dirty form requires confirmation",async({page})=>{
  await page.goto("/subjects");
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await button("Add subject").click();
  const name=page.getByLabel("Name",{exact:true});
  await name.fill("Study skills");
  await page.keyboard.press("Escape");
  await button("Cancel").click();
  await expect(name).toHaveValue("Study skills");
  const attempts:string[]=[];
  await page.route("**/api/v1/workspace",route=>{
    const request=route.request();
    if(request.method()!=="POST") return route.fallback();
    attempts.push(request.postDataJSON().id+"/"+request.headers()["idempotency-key"]);
    return route.fulfill({status:503,json:{error:{code:"WRITE_UNCONFIRMED"}}});
  });
  await button("Save subject").click();
  await expect(page.getByText(/Save unconfirmed/)).toBeVisible();
  await button("Save subject").click();
  await expect.poll(()=>attempts.length).toBe(2);
  expect(attempts[1]).toBe(attempts[0]);
  await expect(button("Save subject")).toBeEnabled();
  await button("Close").click();
  await button("Discard changes").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
