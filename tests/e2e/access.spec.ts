import { expect,test } from "@playwright/test";
import { login } from "../fixtures/planner";

test("all direct planner URLs redirect and the login is neutral",async({page,request})=>{
  test.setTimeout(90000);
  for(const route of ["","home","tasks","calendar","garden","focus","settings","subjects","schedule","semesters","letters","notifications","about"]) {
    const response=await request.get("/"+route,{maxRedirects:0});
    expect(response.status(),route).toBe(307);
    expect(response.headers().location).toMatch(/\/login$/);
  }
  await page.setViewportSize({width:320,height:640});
  const res=await page.goto("/tasks");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText(/Open your private invitation/)).toBeVisible();
  await expect(page.getByText(/Google/)).toHaveCount(0);
  expect(await res!.text()).not.toMatch(/Trixiey|\bGom\b|BS Psychology|student@example|Cognitive Psychology/);
  await page.screenshot({path:"out/phase04/login-"+page.context().browser()?.browserType().name()+".png"});
});

test("API denies missing, forged, expired and wrong-stage cookies",async({context,page})=>{
  const api="/api/v1/workspace";
  expect((await context.request.get(api)).status()).toBe(401);
  expect((await context.request.post(api,{data:{}})).status()).toBe(401);
  await login(context,3600,"production");
  expect((await context.request.get(api)).status()).toBe(401);
  expect((await context.request.get("/letters",{maxRedirects:0})).status()).toBe(307);
  await login(context,-100);
  expect((await context.request.get(api)).status()).toBe(401);
  await context.addCookies([{name:"bloom-device",value:"invalid",url:"http://127.0.0.1:3173"}]);
  await page.goto("/login#invite=invalid");
  await page.getByRole("button",{name:"Open Bloom"}).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText(/Couldn’t open Bloom/)).toBeVisible();
  expect((await context.request.get(api)).status()).toBe(401);
});

test("valid device reaches guarded pages but storage fails closed",async({context,page})=>{
  await login(context);
  const session=await context.request.get("/api/auth/session");
  expect(session.status()).toBe(200);
  const claims=await session.json();
  expect(Date.parse(claims.expires)).toBeGreaterThan(Date.now());
  expect(Object.keys(claims)).toEqual(["expires"]);
  const res=await context.request.get("/api/v1/workspace");
  expect(res.status()).toBe(503);
  expect(res.headers()["cache-control"]).toContain("no-store");
  expect((await context.request.post("/api/v1/workspace",{headers:{Origin:"https://example.invalid"}})).status()).toBe(403);
  expect((await context.request.post("/api/v1/workspace",{headers:{Origin:"http://127.0.0.1:3173"}})).status()).toBe(403);
  await page.goto("/calendar");
  await expect(page.getByRole("alert").filter({hasText:"Couldn’t load your planner"})).toBeVisible();
  await expect(page.getByText("Fictional data")).toHaveCount(0);
  await page.getByRole("button",{name:"Forget this browser"}).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.request.get("/api/v1/workspace")).status()).toBe(401);
});
