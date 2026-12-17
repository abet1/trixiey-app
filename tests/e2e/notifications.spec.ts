import {expect} from "@playwright/test";
import {test} from "../fixtures/planner";

test.use({viewport:{width:320,height:740},userAgent:"Desktop notification fixture"});
test("only Enable requests permission and denial leaves reminders available",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,"Notification",{value:{permission:"default",requestPermission:async()=>{
      document.body.dataset.requested="true";
      return "denied";
    }}});
    if(!("PushManager" in window)) Object.defineProperty(window,"PushManager",{value:{}});
  });
  await page.route("**/api/v1/notifications",route=>route.fulfill({json:{configured:true,unlocked:route.request().method()==="POST"}}));
  await page.goto("/notifications");
  await page.getByLabel("Notification access key").fill("fixture");
  await page.getByRole("button",{name:"Unlock alerts"}).click();
  const enable=page.getByRole("button",{name:"Enable notifications"});
  await expect(enable).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-requested","true");
  await expect(page.getByLabel("Show details on the lock screen")).not.toBeChecked();
  await enable.click();
  await expect(page.getByText(/Notifications are blocked/)).toBeVisible();
  await expect(enable).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("saves private defaults, tests a single device and disables delivery",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,"Notification",{value:{permission:"granted"}});
    if(!("PushManager" in window)) Object.defineProperty(window,"PushManager",{value:{}});
    let subscribed=false;
    const subscription={
      toJSON:()=>({endpoint:"https://web.push.apple.com/fixture"}),
      unsubscribe:async()=>{subscribed=false;document.body.dataset.removed="true";return true;},
    };
    const reg=Object.assign(new EventTarget(),{active:true,pushManager:{
      subscribe:async()=>{subscribed=true;return subscription;},
      getSubscription:async()=>subscribed?subscription:null,
    }});
    Object.defineProperty(navigator,"serviceWorker",{value:Object.assign(new EventTarget(),{
      register:async()=>reg,getRegistration:async()=>reg,
    })});
  });
  const unlocked={configured:true,unlocked:true,publicKey:"YWJj"};
  await page.route("**/api/v1/notifications",route=>route.fulfill({json:unlocked}));
  const calls:string[]=[];
  await page.route("**/api/v1/push/*",async route=>{
    const request=route.request();
    const path=new URL(request.url()).pathname.split("/").at(-1);
    calls.push(request.method()+" "+path);
    if(request.method()==="DELETE") return route.fulfill({json:{disabled:true}});
    if(path==="test"){
      expect(Object.keys(request.postDataJSON())).toEqual(["requestId"]);
      return route.fulfill({json:{accepted:true}});
    }
    const {choices}=request.postDataJSON();
    expect(choices).toMatchObject({detailed:false,classes:true,quiet:true});
    await route.fulfill({json:{...unlocked,enabled:true,choices}});
  });
  await page.goto("/notifications");
  await page.getByLabel("Upcoming classes").check();
  await page.getByRole("button",{name:"Enable notifications"}).click();
  await page.getByRole("button",{name:"Send test notification"}).click();
  await expect(page.getByText(/Test accepted by/)).toBeVisible();
  await page.getByRole("button",{name:"Disable notifications"}).click();
  await expect(page.getByText(/Notifications disabled on this device/)).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-removed","true");
  expect(calls).toEqual(["POST subscriptions","POST test","DELETE subscriptions"]);
});

test("explains installation on iPhone and keeps unsupported browsers usable",async({page})=>{
  await page.route("**/api/v1/notifications",route=>route.fulfill({json:{configured:true}}));
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"userAgent",{value:"iPhone"});
    Object.defineProperty(navigator,"standalone",{value:false,configurable:true});
    Reflect.deleteProperty(window,"Notification");
  });
  await page.goto("/notifications");
  await expect(page.getByText(/On iPhone, install Bloom/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Unlock alerts"})).toHaveCount(0);
  await page.evaluate(()=>{
    Object.defineProperty(navigator,"standalone",{value:true});
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByText(/browser can.t receive Web Push/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Enable notifications"})).toHaveCount(0);
});
