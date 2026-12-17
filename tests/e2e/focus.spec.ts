import {expect,type Page} from "@playwright/test";
import {test} from "../fixtures/planner";

test.use({viewport:{width:320,height:770}});
test.setTimeout(60000);
const button=(page:Page,name:string)=>page.getByRole("button",{name,exact:true});
const view=(page:Page)=>page.getByRole("timer");

test("refresh restores a running timer, pauses survive sleep and only the active time is saved",async({page},info)=>{
  await page.clock.install();
  await page.goto("/focus");
  await expect(view(page)).toHaveText("25:00");
  await button(page,"Mute completion sound").click();
  await expect(button(page,"Enable completion sound")).toBeVisible();
  await page.getByLabel("Task (optional)").selectOption({label:"Practice z-scores"});
  await expect(page.getByLabel("Study subject")).toHaveValue(/.+/);
  await button(page,"Start").click();
  await expect(button(page,"Pause")).toBeVisible();
  await page.clock.fastForward(600000);
  await page.reload();
  await expect(view(page)).toHaveText(/^(14:5\d|15:00)$/);
  await button(page,"Pause").click();
  await expect(button(page,"Resume")).toBeVisible();
  const paused=await view(page).innerText();
  await page.clock.fastForward(480000);
  await page.reload();
  await expect(button(page,"Enable completion sound")).toBeVisible();
  await expect(view(page)).toHaveText(paused);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.screenshot({path:"out/phase07/focus-"+info.project.name+".png",animations:"disabled"});
  await button(page,"Resume").click();
  await expect(button(page,"Pause")).toBeVisible();
  await page.clock.fastForward(2100000);
  await expect(button(page,"Short break")).toHaveAttribute("aria-pressed","true");
  await expect(page.getByText("Synced",{exact:true})).toBeVisible();
  await expect(page.getByRole("listitem").filter({hasText:"Practice z-scores"})).toContainText("25 min");
  await button(page,"Skip break").click();
  await expect(view(page)).toHaveText("25:00");
});

test("offline completion survives a failed sync, warns before clearing and retries the same ID",async({page,context})=>{
  await page.clock.install();
  await page.goto("/focus");
  const keys:string[]=[];
  await page.route("**/api/v1/workspace",async route=>{
    if (route.request().method()==="POST") {
      const {id}=route.request().postDataJSON();
      expect(route.request().headers()["idempotency-key"]).toBe(id);
      keys.push(id);
      if (keys.length===1) return route.fulfill({status:503,json:{error:{code:"TEMPORARY"}}});
    }
    return route.fallback();
  });
  await button(page,"Start").click();
  await expect(button(page,"Pause")).toBeVisible();
  await context.setOffline(true);
  await page.clock.fastForward(1600000);
  await expect(page.getByText(/1 pending/)).toBeVisible();
  expect(keys).toHaveLength(0);
  await button(page,"Settings").click();
  await button(page,"Clear local timer data").click();
  await expect(page.getByText(/clears the active timer/)).toBeVisible();
  await button(page,"Cancel").click();
  await button(page,"Close").click();
  await context.setOffline(false);
  await expect(page.getByText(/waiting to sync/)).toBeVisible();
  await button(page,"Retry sync").click();
  await expect(page.getByText("Synced",{exact:true})).toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
  await page.reload();
  await expect(page.getByRole("listitem")).toHaveCount(6);
  await expect(button(page,"Short break")).toHaveAttribute("aria-pressed","true");
});

test("two tabs share one run, one revision and one synchronized completion",async({page,context})=>{
  await page.clock.install();
  await page.goto("/focus");
  const other=await context.newPage();
  await other.goto("/focus");
  await expect(view(other)).toHaveText("25:00");
  const ids:string[]=[];
  context.on("request",r=>{
    if (r.method()==="POST" && r.url().endsWith("/api/v1/workspace")) ids.push(r.postDataJSON().id);
  });
  // Hold a real read transaction until both tabs have submitted Start at the
  // same revision. Otherwise a fast broadcast can turn the second click into Pause.
  await expect(button(page,"Start")).toBeEnabled();
  await expect(button(other,"Start")).toBeEnabled();
  const gate=await page.evaluateHandle(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open("bloom-focus");
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const tx=db.transaction("workspaces","readonly");
    const store=tx.objectStore("workspaces");
    let held=true;
    function read() {
      store.count().onsuccess=()=>{if(held) read();};
    }
    read();
    return {release(){held=false;db.close();}};
  });
  try {
    await Promise.all([button(page,"Start").click(),button(other,"Start").click()]);
  } finally {
    await gate.evaluate(lock=>lock.release());
    await gate.dispose();
  }
  await expect(button(page,"Pause")).toBeVisible();
  await expect(button(other,"Pause")).toBeVisible();
  await page.clock.fastForward(1510000);
  for (const tab of [other,page]) {
    await expect(button(tab,"Short break")).toHaveAttribute("aria-pressed","true");
    await expect(tab.getByText("Synced",{exact:true})).toBeVisible();
    await expect(tab.getByRole("listitem")).toHaveCount(6);
  }
  expect(ids).toHaveLength(1);
});

test("storage refusal prevents a nonrecoverable start",async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,"indexedDB",{get(){throw new Error("denied");}}));
  await page.goto("/focus");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Timer storage is unavailable");
  await expect(button(page,"Start")).toHaveCount(0);
});

test("a lost response is reconciled from workspace history after reopening",async({page})=>{
  await page.clock.install();
  await page.goto("/focus");
  await expect(view(page)).toBeVisible();
  const ids:string[]=[];
  let record:Record<string,unknown>|undefined;
  await page.route("**/api/v1/workspace",async route=>{
    if (route.request().method()==="POST") {
      const {id,fields}=route.request().postDataJSON();
      ids.push(id);
      record={...fields,id,revision:1,createdAt:fields.endedAt,updatedAt:fields.endedAt};
      return route.fulfill({status:503,json:{error:{code:"TEMPORARY"}}});
    }
    return route.fallback();
  });
  await button(page,"Start").click();
  await expect(button(page,"Pause")).toBeVisible();
  await page.clock.fastForward(1510000);
  await expect(page.getByText(/waiting to sync/)).toBeVisible();
  const {fictionalWorkspace}=await import("../fixtures/prototype");
  const fixture=(await fictionalWorkspace(new Date(),"Asia/Manila","Sample")).snapshot();
  await page.route("**/api/v1/workspace",async route=>{
    if (route.request().method()==="POST") return route.fallback();
    return route.fulfill({json:{data:{...fixture,sessions:[...fixture.sessions,record]},
      csrf:"test",timerOwner:"development.fixture",zone:"Asia/Manila"}});
  });
  await page.reload();
  await expect(page.getByText("Synced",{exact:true})).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(6);
  expect(ids).toHaveLength(1);
});

test("the local timer follows the workspace and can be cleared without losing access",async({page})=>{
  await page.goto("/focus");
  await button(page,"Start").click();
  await expect(button(page,"Pause")).toBeVisible();
  const {fictionalWorkspace}=await import("../fixtures/prototype");
  const data=(await fictionalWorkspace(new Date(),"Asia/Manila","Sample")).snapshot();
  await page.route("**/api/v1/workspace",route=>route.fulfill({json:{
    data,csrf:"fixture",timerOwner:"development.other",zone:"Asia/Manila"}}),{times:1});
  await page.reload();
  await expect(button(page,"Start")).toBeVisible();
  await page.reload();
  await expect(button(page,"Pause")).toBeVisible();
  await button(page,"Settings").click();
  await button(page,"Clear local timer data").click();
  await button(page,"Discard local timer data").click();
  await expect(button(page,"Start")).toBeVisible();
  await expect(view(page)).toHaveText("25:00");
  const reset=await page.evaluate(()=>new Promise<boolean>((resolve,reject)=>{
    const request=indexedDB.open("bloom-focus");
    request.onsuccess=()=>{
      const db=request.result;
      const result=db.transaction("workspaces").objectStore("workspaces").getAll();
      result.onsuccess=()=>{db.close();resolve(result.result.every(row=>!row.timer?.run && !row.pending?.length));};
      result.onerror=()=>reject(result.error);
    };
  }));
  expect(reset).toBe(true);
});
