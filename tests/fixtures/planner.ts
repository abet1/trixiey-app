import { test as base } from "@playwright/test";
import { fictionalWorkspace } from "./prototype";
import type {Collection} from "@/domain/repository";

// Only browser requests in these UI tests are intercepted. The app has no test mode.
export const test=base.extend({
  page:async({page},use)=>{
    const fixture=await fictionalWorkspace(new Date(),"Asia/Manila","Gom");
    await page.context().route("**/api/v1/workspace",async route=>{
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
          await fixture.save(key,fields,prev,false,{id});
        }
      }
      await route.fulfill({json:{data:fixture.snapshot(),timerOwner:"development.fixture",csrf:"test",zone:"Asia/Manila"}});
    });
    await use(page);
  },
});
