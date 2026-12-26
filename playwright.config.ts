import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests against the built site. Run `npm run build` first.
 * These run before every deploy. The signed-in ones need a server:
 * `playwright.signed-in.config.ts`.
 */
export default defineConfig({
  testDir: "e2e/signed-out",
  forbidOnly: !!process.env.CI,
  // One retry, so a slow runner does not block a deploy; a real failure fails twice.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node e2e/serve.mjs",
    url: "http://127.0.0.1:4173/login/",
    reuseExistingServer: !process.env.CI,
  },
});
