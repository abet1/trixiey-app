import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {expect,it,vi} from "vitest";

const source=readFileSync("public/sw.js","utf8");
const origin="https://bloom.example";
function worker() {
  const handlers=new Map<string,(event:unknown)=>void>();
  const fetch=vi.fn();
  const put=vi.fn();
  const caches={
    match:vi.fn().mockResolvedValue("offline"),
    open:async()=>({put}),
    keys:async()=>["bloom-public-v1","bloom-public-v2","another-app"],
    delete:vi.fn(),
  };
  const self={location:{origin},addEventListener:handlers.set.bind(handlers),registration:{showNotification:vi.fn()},clients:{claim:vi.fn(),matchAll:vi.fn().mockResolvedValue([]),openWindow:vi.fn()},skipWaiting:vi.fn()};
  runInNewContext(source,{self,fetch,caches,Request,URL,Response});
  function run(key:string,request?:unknown,extra:object={}) {
    let answer:Promise<unknown>|undefined;
    const respond=(value:Promise<unknown>)=>{answer=value;};
    handlers.get(key)!({...extra,request,respondWith:respond,waitUntil:respond});
    return answer;
  }
  function visit(path:string,init:RequestInit={}) {
    const request=new Request(new URL(path,origin),init);
    return run("fetch",{url:request.url,headers:request.headers,method:request.method,mode:"navigate"});
  }
  return {caches,self,fetch,put,run,visit};
}

it("never intercepts private APIs, OAuth, external origins, tokens or mutations",()=>{
  const {fetch,caches,visit}=worker();
  for(const path of ["/api/v1/workspace","/api/auth/session","/login","/auth/google","/oauth/callback",
    "https://accounts.google.com/","/_next/static/chunks/chunk.js"])
    expect(visit(path)).toBeUndefined();
  expect(visit("/tasks",{method:"POST"})).toBeUndefined();
  expect(visit("/focus",{headers:{Authorization:"fixture"}})).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
  expect(caches.match).not.toHaveBeenCalled();
});

it("passes redirects and HTTP errors through and uses a neutral fallback only on network failure",async()=>{
  const {visit,fetch,caches,put}=worker();
  for(const status of [307,401,403,500]) {
    const result=new Response(null,{status});
    fetch.mockResolvedValueOnce(result);
    expect(await visit("/tasks")).toBe(result);
  }
  expect(caches.match).not.toHaveBeenCalled();
  fetch.mockRejectedValueOnce(new TypeError("offline"));
  expect(await visit("/letters")).toBe("offline");
  expect(caches.match).toHaveBeenCalledWith("/offline.html",{cacheName:"bloom-public-v2"});
  expect(put).not.toHaveBeenCalled();
});

it("rejects unexpected install responses, waits for activation and removes only old Bloom assets",async()=>{
  const {run,fetch,put,caches,self}=worker();
  fetch.mockResolvedValue(new Response("login",{headers:{"content-type":"text/html"}}));
  await expect(run("install")).rejects.toThrow("Missing public resource");
  expect(put).not.toHaveBeenCalled();
  expect(self.skipWaiting).not.toHaveBeenCalled();
  await run("activate");
  expect(caches.delete.mock.calls).toEqual([["bloom-public-v1"]]);
  expect(self.clients.claim).toHaveBeenCalledOnce();
});

it("shows a visible fallback and validates notification routes again on click",async()=>{
  const {run,self}=worker();
  const show=self.registration.showNotification;
  await run("push",undefined,{data:{json(){throw Error();}}});
  expect(show).toHaveBeenCalledWith("Bloom",expect.objectContaining({body:"You have a reminder in Bloom.",data:{path:"/"}}));
  await run("push",undefined,{data:{json:()=>({body:"Test",route:"/tasks"})}});
  expect(show).toHaveBeenLastCalledWith("Bloom",expect.objectContaining({body:"Test",data:{path:"/tasks"}}));
  const close=vi.fn(),focus=vi.fn();
  for(const path of ["//outside.example","/api/v1/workspace","/tasks?destination=other","javascript:void(0)"]){
    await run("notificationclick",undefined,{notification:{close,data:{path}}});
    expect(self.clients.openWindow).toHaveBeenLastCalledWith(origin+"/");
  }
  self.clients.matchAll.mockResolvedValueOnce([{url:origin+"/tasks",focus}]);
  await run("notificationclick",undefined,{notification:{close,data:{path:"/tasks"}}});
  expect(focus).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledTimes(5);
});
