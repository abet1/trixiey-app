import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";

const baseURL = "http://127.0.0.1:3173";

export default defineConfig({
  testDir: "./tests/e2e",
  expect: { timeout: 15000 },
  use: { baseURL },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit", serviceWorkers:"block" } },
  ],
  webServer: {
    env:{
      BLOOM_ENV:"development",APP_ORIGIN:baseURL,BLOOM_DEVICE_SECRET:randomBytes(32).toString("hex"),
      BLOOM_SPREADSHEET_ID:"",GOOGLE_SERVICE_ACCOUNT_EMAIL:"",GOOGLE_PRIVATE_KEY:"",
      BLOOM_EXPORT_KEY_HASH:"",PUSH_ACCESS_KEY:"",PUSH_STORAGE_KEY:"",VAPID_PRIVATE_KEY:"",CRON_SECRET:"",SCRIPT_DISPATCH_SECRET:"",
    },
    command: process.env.BLOOM_TEST_PRODUCTION
      ? "npm run start -- --hostname 127.0.0.1 --port 3173"
      : "npm run dev -- --hostname 127.0.0.1 --port 3173",
    url: baseURL,
    timeout: 120_000,
  },
});
