/**
 * Starts evnx-server for the signed-in tests, from a checkout beside this one
 * (or `EVNX_SERVER_DIR`), and keeps its log: with `EMAIL_TRANSPORT=log` the
 * verification link is printed there, which is how the tests read their mail.
 *
 * It needs the Postgres and Valkey from evnx-server's `docker/docker-compose.yml`.
 *
 * ⚠️ Local databases only. The tests create accounts and never clean up.
 * ⚠️ The Paddle values are made up. The tests sign their own webhooks with this
 * secret, and nothing here can reach a real Paddle account.
 */
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { LOG, PORT, PRICE, WEBHOOK_SECRET } from "./settings.mjs";

const dir = resolve(process.env.EVNX_SERVER_DIR ?? "../evnx-server");
if (!existsSync(`${dir}/Cargo.toml`)) {
  console.error(`No evnx-server at ${dir}. Set EVNX_SERVER_DIR.`);
  process.exit(1);
}
const database =
  process.env.E2E_DATABASE_URL ?? "postgresql://evnx:evnx_dev_password@localhost:5432/evnx_dev";
const valkey = process.env.E2E_VALKEY_URL ?? "redis://:evnx_valkey_dev@127.0.0.1:6379/0";
for (const url of [database, valkey])
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
    console.error("These tests write to the database, so it must be on this computer.");
    process.exit(1);
  }

mkdirSync("test-results", { recursive: true });
const log = createWriteStream(LOG);
const server = spawn("cargo", ["run", "--quiet"], {
  cwd: dir,
  // Set here, so a `.env` in the checkout cannot point the tests elsewhere.
  env: {
    ...process.env,
    SQLX_OFFLINE: "true",
    NO_COLOR: "1",
    RUST_LOG: "info",
    ENVIRONMENT: "development",
    SERVER_HOST: "127.0.0.1",
    SERVER_PORT: String(PORT),
    PUBLIC_API_URL: `http://127.0.0.1:${PORT}`,
    PUBLIC_APP_URL: "http://127.0.0.1:4173",
    FRONTEND_URL: "http://127.0.0.1:4173",
    DATABASE_URL: database,
    VALKEY_URL: valkey,
    JWT_SECRET: "signed-in-tests-only-signed-in-tests-only-signed-in-tests-only",
    EMAIL_TRANSPORT: "log",
    EMAIL_FROM: "noreply@localhost",
    RESEND_API_KEY: "unused",
    STORAGE_BACKEND: "local",
    STORAGE_BUCKET: "unused",
    STORAGE_REGION: "unused",
    STORAGE_LOCAL_PATH: resolve("test-results/blobs"),
    PADDLE_ENVIRONMENT: "sandbox",
    PADDLE_API_KEY: "pdl_sdbx_apikey_not_a_real_key",
    PADDLE_WEBHOOK_SECRET: WEBHOOK_SECRET,
    PADDLE_PRICE_TEAM_MONTHLY: PRICE,
  },
});
for (const s of [server.stdout, server.stderr]) {
  s.pipe(log);
  s.pipe(process.stderr);
}
server.on("exit", (code) => process.exit(code ?? 1));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.kill(sig));
