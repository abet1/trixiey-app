import {expect} from "@playwright/test";
import {test} from "../fixtures/planner";

test("requires fresh owner proof, clears it and downloads private JSON on success",async({page,request})=>{
  await page.setViewportSize({width:320,height:680});
  const route="/api/v1/export";
  expect((await request.get(route)).status()).toBe(405);
  const denied=await request.post(route);
  expect(denied.status()).toBe(503);
  expect(denied.headers()["cache-control"]).toContain("no-store");
  let count=0;
  const key="b".repeat(64);
  await page.route("**"+route,async r=>{
    const req=r.request();
    expect(req.method()).toBe("POST");
    expect(req.url()).not.toContain(key);
    expect(req.headers().authorization).toBe("Bearer "+key);
    count++;
    if(count===1) return r.fulfill({status:401,json:{error:"EXPORT_UNAVAILABLE"}});
    return r.fulfill({json:{schemaVersion:5,records:{Tasks:[]}}});
  });
  await page.goto("/settings");
  await page.getByText("Export planner data",{exact:true}).click();
  await expect(page.getByText(/unreleased letters/)).toBeVisible();
  const field=page.getByLabel("Owner export key");
  const download=page.getByRole("button",{name:"Download private JSON"});
  await field.fill(key);
  await download.click();
  await expect(page.getByText("Check the owner export key.")).toBeVisible();
  await expect(field).toHaveValue("");
  await field.fill(key);
  const file=page.waitForEvent("download");
  await download.click();
  expect((await file).suggestedFilename()).toMatch(/^bloom-export-.*\.json$/);
  await expect(field).toHaveValue("");
  expect(count).toBe(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
