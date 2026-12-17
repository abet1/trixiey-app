import {expect,type Page} from "@playwright/test";
import {test} from "../fixtures/planner";
import {fictionalWorkspace} from "../fixtures/prototype";

test.use({viewport:{width:390,height:844},timezoneId:"America/Los_Angeles"});

async function firstVisit(page:Page) {
  const now=new Date("2026-03-05T10:00:00Z");
  await page.clock.setFixedTime(now);
  const fixture=await fictionalWorkspace(now,"Asia/Manila","Sample");
  let settings={...fixture.snapshot().settings[0],welcomeDone:false};
  await page.route("**/api/v1/workspace",async route=>{
    if(route.request().method()==="POST") {
      const {fields}=route.request().postDataJSON();
      settings={...settings,...fields,revision:settings.revision+1};
    }
    await route.fulfill({json:{data:{...fixture.snapshot(),messages:[],settings:[settings]},
      zone:"Asia/Manila",csrf:"test",timerOwner:"development.fixture"}});
  });
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Good evening, Sample!");
}

test("welcome is optional, remembered on reload, and available again in settings",async({page})=>{
  await firstVisit(page);
  await page.getByRole("button",{name:"Take a tour"}).click();
  await page.getByRole("button",{name:"Got it"}).click();
  await expect(page.getByText("Take a tour")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("h1")).toContainText("Sample!");
  await expect(page.getByText("Take a tour")).toHaveCount(0);
  await page.goto("/settings");
  await page.getByRole("button",{name:"Explore Bloom"}).click();
  await expect(page.getByRole("dialog")).toContainText("Grow your garden");
});

test("skip persists and an empty mailbox remains useful",async({page})=>{
  await firstVisit(page);
  await page.getByRole("button",{name:"Skip",exact:true}).click();
  await expect(page.getByText("Take a tour")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("h1")).toContainText("Sample!");
  await expect(page.getByText("Take a tour")).toHaveCount(0);
  await page.getByRole("link",{name:"Visit Letters"}).click();
  await expect(page.getByText(/No note today/)).toBeVisible();
  await expect(page.getByText(/permanent home/)).toBeVisible();
  await expect(page.getByText(/mailbox is quiet/)).toBeVisible();
});

test("profile choices survive navigation and turn off decorative motion",async({page})=>{
  await page.goto("/settings");
  await page.getByLabel("Preferred display name").fill("Example Student");
  await page.getByLabel("Nickname for greetings").fill("Sunshine");
  await page.getByLabel("Degree (optional)").fill("Example degree");
  await page.getByLabel("Greeting",{exact:true}).selectOption("welcome");
  await page.getByLabel("Show sunflower mascot").uncheck();
  await page.getByLabel("Decorative animation").uncheck();
  await page.getByRole("button",{name:"Save profile"}).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Welcome back, Sunshine!");
  await expect(page.locator(".meadow > svg")).toHaveCount(1);
  await page.goto("/about");
  await expect(page.getByText("For Example Student")).toBeVisible();
  await expect(page.getByText("Example degree")).toBeVisible();
  await page.getByRole("link",{name:"Made for You"}).click();
  await page.getByRole("button",{name:"Open letter"}).click();
  await expect(page.locator("dialog .flap")).toHaveCSS("animation-name","none");
});

test("a local midnight refreshes the mailbox and preserves plain text",async({page})=>{
  const before=new Date("2026-01-01T15:59:59Z");
  await page.clock.setFixedTime(before);
  const base=(await fictionalWorkspace(before,"Asia/Manila","Sample")).snapshot();
  const note=base.messages[0];
  let day="2026-01-01";
  await page.route("**/api/v1/workspace",route=>route.fulfill({json:{data:{...base,messages:[
    {...note,showOn:day,body:"Note for "+day},
    ...(day==="2026-01-02"?[{...note,id:"new",kind:"letter",showOn:day,title:"Second day",body:"<em>Plain text</em>"}]:[]),
  ]},zone:"Asia/Manila",csrf:"test",timerOwner:"development.fixture"}}));
  await page.goto("/");
  await page.getByRole("link",{name:/Note for 2026-01-01/}).click();
  await expect(page.getByText("Note for 2026-01-01")).toBeVisible();
  await expect(page.getByText("Second day")).toHaveCount(0);
  day="2026-01-02";
  await page.clock.setFixedTime(new Date("2026-01-01T16:00:00Z"));
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText("Note for 2026-01-02")).toBeVisible();
  await page.getByRole("button",{name:/Second day/}).click();
  await expect(page.getByRole("dialog")).toContainText("<em>Plain text</em>");
  await expect(page.locator("dialog em")).toHaveCount(0);
});

test("letters fit small screens, respect reduced motion and return focus after reading",async({page},info)=>{
  const base=(await fictionalWorkspace(new Date(),"Asia/Manila","Sample")).snapshot();
  await page.route("**/api/v1/workspace",route=>route.fulfill({json:{data:base,
    zone:"Asia/Manila",csrf:"test",timerOwner:"development.fixture"}}));
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/letters");
  const opener=page.getByRole("button",{name:"Open letter"});
  await expect(opener).toBeVisible();
  for (const width of [1440,768,430,390,375,320]) {
    await page.setViewportSize({width,height:800});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    if(width===390) await page.screenshot({path:"out/phase09/letters-"+info.project.name+".png"});
  }
  await expect(page.getByText(/A little corner/)).toHaveCount(0);
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("A little corner");
  await expect(page.locator("dialog .flap")).toHaveCSS("animation-name","none");
  await page.screenshot({path:"out/phase09/read-"+info.project.name+".png"});
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await page.getByRole("button",{name:/busy morning/}).click();
  await page.getByRole("button",{name:"Back to letters"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
