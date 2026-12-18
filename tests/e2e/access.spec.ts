import {expect,test} from "@playwright/test";

test("all planner routes open directly without a cookie or invitation",async({page,request})=>{
  test.setTimeout(90000);
  for (const route of ["","tasks","calendar","garden","focus","settings","subjects","schedule","semesters","letters","notifications","about"]) {
    const response=await request.get("/"+route,{maxRedirects:0});
    expect(response.status(),route).toBe(200);
    expect(response.headers()["set-cookie"]).toBeUndefined();
    expect(await response.text()).not.toMatch(/Trixiey|\bGom\b|BS Psychology|Open your private invitation/i);
  }
  const alias=await request.get("/home",{maxRedirects:0});
  expect(alias.status()).toBe(307);
  expect(alias.headers().location).toBe("/");
  await page.goto("/home");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("alert").filter({hasText:"load your planner"})).toBeVisible();
  await expect(page.getByText(/invitation|Fictional data/)).toHaveCount(0);
});

test("no enrollment endpoint remains and a missing workbook fails without leaking credentials",async({request})=>{
  const api="/api/v1/workspace";
  expect((await request.post("/api/auth/session")).status()).toBe(404);
  const res=await request.get(api);
  expect(res.status()).toBe(503);
  expect(res.headers()["cache-control"]).toContain("no-store");
  expect(await res.text()).not.toMatch(/GOOGLE_PRIVATE_KEY|BLOOM_SPREADSHEET_ID/);
  for (const Origin of ["https://example.invalid","http://127.0.0.1:3173"])
    expect((await request.post(api,{headers:{Origin}})).status()).toBe(403);
});
