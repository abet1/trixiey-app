import { expect } from "@playwright/test";
import { test } from "../fixtures/planner";

for (const [width,height] of [[320,640],[375,812],[390,844],[430,932],[768,1024],[1440,900]]) {
  test(`shell at ${width}px`, async ({page}, info) => {
    test.setTimeout(90000);
    await page.setViewportSize({width,height});
    await page.goto("/");
    await expect(page.getByRole("heading", {name:/Good (morning|afternoon|evening), Gom!/})).toBeVisible();
    for (const name of ["Home","Calendar","Tasks","Focus","Garden"]) {
      const link = page.getByRole("navigation").getByRole("link",{name});
      if (name !== "Home") await link.click();
      await expect(link).toHaveAttribute("aria-current","page");
      await expect(page.locator("main h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(await page.locator("nav").evaluate(nav => nav.getBoundingClientRect().bottom)).toBeLessThanOrEqual(height);
      if (process.env.BLOOM_SCREENSHOTS && info.project.name === "chromium") {
        await page.screenshot({ path: `out/phase03/${width}-${name}.png` });
      }
    }
  });
}

test("settings, calendar, and the in-memory task flow", async ({page}) => {
  test.setTimeout(60000);
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", {name,exact:true});
  const dialog = page.getByRole("dialog");
  await button("Settings").click();
  await page.getByLabel("Start the week on").selectOption("Sunday");
  await page.keyboard.press("Escape");
  await expect(button("Settings")).toBeFocused();
  await expect(page.locator(".day").first()).toContainText("Sun");
  await button("Notifications").click();
  await expect(dialog).toContainText("Due soon");
  await button("Close").click();
  await button("Next week").click();
  await button("Today").click();
  await button("Add task").click();
  await dialog.getByRole("button",{name:"Add task"}).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await page.getByLabel("Task name").fill("Practice quiz");
  await page.getByLabel("Notes (optional)").fill("Review answers");
  await dialog.getByRole("button",{name:"Add task"}).click();
  await expect(page.getByText("Task added")).toBeVisible();
  await button("Dismiss").click();
  await page.getByRole("link",{name:"Tasks"}).click();
  await page.getByRole("searchbox").fill("Practice quiz");
  await page.getByRole("checkbox",{name:"Practice quiz"}).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value","1");
  await page.getByRole("tab",{name:"All"}).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab",{name:"Completed"})).toBeFocused();
  await button("Remove Practice quiz").click();
  await button("Cancel").click();
  await button("Remove Practice quiz").click();
  await button("Remove").click();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
});

test("small screen with enlarged type and landscape navigation", async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:/Good (morning|afternoon|evening), Gom!/})).toBeVisible();
  await page.addStyleTag({content:"html { font-size: 200% }"});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button",{name:"Add task"}).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:844,height:390});
  await page.getByRole("link",{name:"Calendar"}).click();
  await expect(page.getByRole("heading",{name:"Calendar"})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(844);
});

test("focus controls and garden guide work with reduced motion", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/focus");
  await page.getByRole("button",{name:"Start"}).click();
  await expect(page.getByRole("timer")).toHaveText("24:59");
  await page.getByRole("button",{name:"Pause"}).click();
  await page.getByRole("button",{name:"Reset timer"}).click();
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await expect(page.getByRole("timer")).toHaveText("25:00");
  await page.getByRole("link",{name:"Garden"}).click();
  await page.getByRole("button",{name:"Tulip"}).click();
  await expect(page.getByRole("dialog")).toContainText("A moment of kindness");
});
