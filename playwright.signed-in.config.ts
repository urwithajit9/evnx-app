import { defineConfig, devices } from "@playwright/test";
import { API } from "./e2e/signed-in/settings.mjs";

/**
 * Signed-in tests against a real evnx-server on this computer. Run them before
 * merging a change to sign-in, vaults, organisations or billing. Not part of the
 * deploy: it would have to build the server each time (owner, 2026-12-26).
 *
 * See "Tests" in README.md.
 */
export default defineConfig({
  testDir: "e2e/signed-in",
  // Argon2id at real cost, several times per test.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
  },
  webServer: [
    { command: "node e2e/serve.mjs", url: "http://127.0.0.1:4173/login/" },
    {
      command: "node e2e/signed-in/server.mjs",
      url: `${API}/health`,
      // The first run compiles the server.
      timeout: 15 * 60_000,
    },
  ],
});
