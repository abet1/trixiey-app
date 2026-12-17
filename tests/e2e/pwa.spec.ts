import {expect,type Page} from "@playwright/test";
import {test} from "../fixtures/planner";
import {fictionalWorkspace} from "../fixtures/prototype";
import type {Collection} from "@/domain/repository";

test.use({serviceWorkers:"allow",viewport:{width:375,height:760}});
test.setTimeout(60000);
const production=!!process.env.BLOOM_TEST_PRODUCTION;

// WebKit stops routing Playwright's context mocks once a worker controls the page.
// Keep service workers, navigation, storage and connectivity in the actual browser.
async function workspace(page:Page,record:(id:string)=>void=()=>{}) {
  if (page.context().browser()?.browserType().name()!=="webkit") {
    page.on("request",r=>{
      if(r.method()==="POST" && r.url().endsWith("/workspace")) record(r.postDataJSON().id);
    });
    return;
  }
  const fixture=await fictionalWorkspace(new Date(),"Asia/Manila","Sample");
  await page.exposeFunction("fixtureWorkspace",async(body?:string)=>{
    if(body) {
      const {key,id,fields}=JSON.parse(body);
      record(id);
      await fixture.save(key as Collection,fields,undefined,false,{id});
    }
    return {data:fixture.snapshot(),timerOwner:"development.fixture",csrf:"test",zone:"Asia/Manila"};
  });
  await page.addInitScript(()=>{
    const original=window.fetch.bind(window);
    const bridge=window as Window & {fixtureWorkspace?:(body?:string)=>Promise<unknown>};
    window.fetch=async(input,init)=>{
      if(input!=="/api/v1/workspace") return original(input,init);
      if(!navigator.onLine) throw new TypeError("Offline");
      return Response.json(await bridge.fixtureWorkspace!(init?.body as string|undefined));
    };
  });
}

async function controlled(page:Page) {
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker?.controller)).toBe(true);
}

test("manifest, icons and network-only worker headers",async({page,request})=>{
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href","/manifest.webmanifest");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("sizes","180x180");
  const response=await request.get("/manifest.webmanifest");
  const manifest=await response.json();
  expect(manifest).toMatchObject({id:"/",name:"Bloom",short_name:"Bloom",start_url:"/",scope:"/",display:"standalone",
    background_color:"#fffcf5",theme_color:"#fffcf5"});
  expect(manifest.icons).toContainEqual(expect.objectContaining({purpose:"maskable",sizes:"512x512"}));
  for (const icon of [...manifest.icons,{src:"/icons/apple-touch-icon.png",sizes:"180x180"}]) {
    const res=await request.get(icon.src);
    expect(res.headers()["content-type"]).toContain("image/png");
    const png=await res.body();
    expect(png.readUInt32BE(16)+"x"+png.readUInt32BE(20)).toBe(icon.sizes);
  }
  const headers=(await request.get("/sw.js")).headers();
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["content-security-policy"]).toContain("script-src 'self'");
});

test("only public recovery resources survive activation and private navigation",async({page,context},info)=>{
  test.skip(!production,"Production worker only");
  await workspace(page);
  await page.goto("/offline.html");
  await page.evaluate(async()=>{
    await caches.open("bloom-public-v1");
    await caches.open("unrelated");
  });
  await page.goto("/settings");
  await controlled(page);
  await expect(page.getByText(/Offline recovery ready/)).toBeVisible();
  await page.getByText("Install on iPhone").click();
  await page.getByText(/Add to Home Screen/).scrollIntoViewIfNeeded();
  await page.screenshot({path:"out/phase10/guide-"+info.project.name+".png"});
  await page.goto("/letters");
  await expect(page.getByRole("heading",{name:"Letters",exact:true})).toBeVisible();
  await context.clearCookies();
  await page.goto("/tasks");
  await expect(page.locator("h1")).toHaveText("Tasks");
  await page.goto("/login#invite=retired");
  await expect(page.locator("h1")).toContainText("Good");
  expect(page.url()).not.toContain("invite");
  const keys=await page.evaluate(()=>caches.keys());
  expect(keys.sort()).toEqual(["bloom-public-v2","unrelated"]);
  const paths=await page.evaluate(async()=>{
    const cache=await caches.open("bloom-public-v2");
    return (await cache.keys()).map(r=>new URL(r.url).pathname+new URL(r.url).search);
  });
  expect(paths.sort()).toEqual(["/offline.html","/offline.js","/offline.css","/icons/apple-touch-icon.png",
    "/icons/bloom-192.png","/icons/bloom-512.png","/icons/maskable-512.png"].sort());
});

test("standalone opens directly on a fresh visit and after clearing cookies",async({page,context})=>{
  await workspace(page);
  await page.addInitScript(()=>Object.defineProperty(navigator,"standalone",{value:true}));
  await page.goto("/settings");
  await expect(page.getByText(/Online · Standalone app/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Preferred display name")).toBeVisible();
  await context.clearCookies();
  await page.reload();
  await expect(page.getByText(/Online . Standalone app/)).toBeVisible();
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Good");
  await expect(page.getByText(/invitation/i)).toHaveCount(0);
});

test("an offline academic draft survives rotation and saves only on explicit retry",async({page,context})=>{
  let saves=0;
  await workspace(page,()=>{saves++;});
  await page.setViewportSize({width:320,height:640});
  await page.goto("/");
  await page.getByRole("button",{name:"Add task"}).click();
  const dialog=page.getByRole("dialog");
  const title=dialog.getByLabel("Task name");
  await title.fill("Offline draft");
  expect(await title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await context.setOffline(true);
  await expect(page.getByText(/Planner changes need a connection/)).toBeVisible();
  await page.setViewportSize({width:844,height:390});
  const save=dialog.getByRole("button",{name:"Add task",exact:true});
  await save.click();
  await expect(dialog.getByRole("alert")).toContainText("Offline");
  await expect(title).toHaveValue("Offline draft");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(844);
  await context.setOffline(false);
  await expect(page.getByText(/Planner changes need a connection/)).toHaveCount(0);
  expect(saves).toBe(0);
  await save.click();
  await expect(dialog).toHaveCount(0);
  expect(saves).toBe(1);
});

test("offline restart shows only a countdown, then reconciles once after reconnect",async({page,context},info)=>{
  test.skip(!production,"Production worker only");
  const now=Date.now();
  await page.clock.setFixedTime(new Date(now));
  const ids:string[]=[];
  await workspace(page,id=>ids.push(id));
  await page.goto("/focus");
  await controlled(page);
  await page.getByLabel("Task (optional)").selectOption({label:"Practice z-scores"});
  await page.getByRole("button",{name:"Start",exact:true}).click();
  await expect(page.getByRole("button",{name:"Pause"})).toBeVisible();
  await context.setOffline(true);
  await page.clock.setFixedTime(new Date(now+600000));
  await page.reload();
  await expect(page.getByRole("heading",{name:"Bloom is offline"})).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("15:00");
  await expect(page.locator("body")).not.toContainText("Practice z-scores");
  await page.screenshot({path:"out/phase10/offline-"+info.project.name+".png"});
  await page.clock.setFixedTime(new Date(now+1600000));
  await expect(page.getByRole("timer")).toHaveText("00:00");
  expect(ids).toHaveLength(0);
  await context.setOffline(false);
  await expect.poll(()=>ids.length).toBe(1);
  await expect(page.getByText("Synced",{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("listitem").filter({hasText:"Practice z-scores"})).toHaveCount(1);
  expect(ids).toHaveLength(1);
});
