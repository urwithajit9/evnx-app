import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { API, LOG, PRICE, WEBHOOK_SECRET } from "./settings.mjs";

const PASSWORD = "correct horse battery staple 7";

/**
 * The built site calls https://api.evnx.dev. Its requests are answered by the
 * local server instead, so what is tested is the bundle that gets deployed, with
 * its real CSP.
 */
export async function viaLocalServer(page: Page) {
  await page.route("https://api.evnx.dev/**", async (route) => {
    const url = route.request().url().replace("https://api.evnx.dev", API);
    await route.fulfill({ response: await route.fetch({ url }) });
  });
}

/** Paddle is asked for two things while buying. Both are answered here. */
export async function fakePaddle(page: Page) {
  const json = (body: unknown) => ({
    json: body,
    headers: { "access-control-allow-origin": "http://127.0.0.1:4173" },
  });
  await page.route("**/api/v1/orgs/*/billing/catalog", (r) =>
    r.fulfill(
      json({
        prices: [
          { price_id: "pri_test_ent", plan: "enterprise", interval: "month", amount: "2900", currency_code: "USD", max_quantity: 999 },
          { price_id: PRICE, plan: "team", interval: "month", amount: "900", currency_code: "USD", max_quantity: 999 },
        ],
      }),
    ),
  );
  await page.route("**/api/v1/orgs/*/billing/invoices", (r) => r.fulfill(json({ invoices: [] })));
  await page.route("**/api/v1/orgs/*/checkout", (r) =>
    r.fulfill(json({ transaction_id: "txn_test", checkout_url: "http://127.0.0.1:4173/404.html" })),
  );
}

/** What Paddle sends when a card is charged, signed as Paddle signs it. */
export async function paymentArrives(orgId: string) {
  const body = JSON.stringify({
    event_id: `evt_${randomUUID()}`,
    event_type: "subscription.created",
    occurred_at: new Date().toISOString(),
    data: {
      id: `sub_${randomUUID()}`,
      status: "active",
      customer_id: `ctm_${randomUUID()}`,
      custom_data: { org_id: orgId },
      current_billing_period: { ends_at: new Date(Date.now() + 30 * 864e5).toISOString() },
      scheduled_change: null,
      items: [{ quantity: 1, price: { id: PRICE } }],
    },
  });
  const ts = Math.floor(Date.now() / 1000);
  const h1 = createHmac("sha256", WEBHOOK_SECRET).update(`${ts}:${body}`).digest("hex");
  const res = await fetch(`${API}/api/v1/billing/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "paddle-signature": `ts=${ts};h1=${h1}` },
    body,
  });
  expect(res.status, await res.text()).toBe(200);
}

async function verificationLink(email: string): Promise<string> {
  let link: string | undefined;
  await expect(() => {
    const line = readFileSync(LOG, "utf8").split("\n").find((l) => l.includes(email) && l.includes("token="));
    link = line?.match(/https?:\/\/[^\s"]+token=[^\s"]+/)?.[0];
    expect(link).toBeTruthy();
  }).toPass({ timeout: 10_000 });
  return link!;
}

/** Fill in the register form that is open, verify, and sign in from that new tab. */
export async function registerAndSignIn(
  page: Page,
  prepare: (tab: Page) => Promise<void> = async () => {},
): Promise<Page> {
  const email = `e2e-${randomUUID()}@example.com`;
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Master password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm master password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email\//, { timeout: 60_000 });

  // As in life: the link in the email opens a tab of its own.
  const tab = await page.context().newPage();
  await viaLocalServer(tab);
  await fakePaddle(tab);
  await prepare(tab);
  await tab.goto(await verificationLink(email));
  await expect(tab.getByRole("heading", { level: 1 })).toHaveText("Your email is verified");
  await tab.getByRole("link", { name: "Sign in" }).click();
  await tab.getByLabel("Email").fill(email);
  await tab.getByLabel("Master password").fill(PASSWORD);
  await tab.getByRole("button", { name: "Sign in", exact: true }).click();
  return tab;
}

/** Pictures for a person to look at: `SHOTS=dir npm run test:signed-in`. */
export async function shot(page: Page, name: string) {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
}
