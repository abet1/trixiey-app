import { test as base, type BrowserContext } from "@playwright/test";
import { createHmac } from "node:crypto";
import { fictionalWorkspace } from "./prototype";
import type {Collection} from "@/domain/repository";

export async function login(context:BrowserContext,maxAge=3600,stage="development") {
  const secret=process.env.PW_BLOOM_SECRET!;
  const url="http://127.0.0.1:3173";
  const body=crypto.randomUUID()+"."+(Date.now()+maxAge*1000);
  const mac=createHmac("sha256",secret).update(JSON.stringify(["bloom-v1",url,stage,"device",body])).digest("hex");
  await context.addCookies([{url,name:"bloom-device",value:body+"."+mac,httpOnly:true}]);
}

// Only browser requests in these UI tests are intercepted. The app has no test mode.
export const test=base.extend({
  page:async({page},use)=>{
    await login(page.context());
    const fixture=await fictionalWorkspace(new Date(),"Asia/Manila","Gom");
    await page.route("**/api/v1/workspace",async route=>{
      const request=route.request();
      if (request.method()==="POST") {
        const {key,id,fields,archive}=request.postDataJSON();
        const prev=await fixture.get(key as Collection,id);
        if (archive && prev) await fixture.archive(key,prev);
        else {
          if (key==="tasks") {
            fields.completedAt=fields.completed?new Date().toISOString():null;
            for (const step of fields.subtasks) step.completedAt=step.completed?new Date().toISOString():null;
          }
          await fixture.save(key,fields,prev,id);
        }
      }
      await route.fulfill({json:{data:fixture.snapshot(),csrf:"test",zone:"Asia/Manila"}});
    });
    await use(page);
  },
});
