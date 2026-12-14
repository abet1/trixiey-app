import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3173";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: {
    command: process.env.BLOOM_TEST_PRODUCTION
      ? "npm run start -- --hostname 127.0.0.1 --port 3173"
      : "npm run dev -- --hostname 127.0.0.1 --port 3173",
    url: baseURL,
    timeout: 120_000,
  },
});
