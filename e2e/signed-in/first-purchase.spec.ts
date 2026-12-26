import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { paymentArrives, registerAndSignIn, shot, viaLocalServer } from "./helpers";

test("from Get Team on evnx.dev to Team limits, without leaving Billing", async ({ page }) => {
  await viaLocalServer(page);
  await page.goto("/billing/?plan=team"); // where evnx.dev/pricing sends them
  await page.getByRole("link", { name: "Get started" }).click();
  const tab = await registerAndSignIn(page);
  await expect(tab).toHaveURL(/\/billing\/\?plan=team$/, { timeout: 60_000 });

  // The organisation, on this page. Typed, because the suggestion once stopped
  // at the first letter and `fill` would not have noticed.
  const unique = randomUUID().slice(0, 8);
  await tab.getByLabel("Organisation name").pressSequentially(`Acme Corp ${unique}`);
  await expect(tab.getByLabel("Address")).toHaveValue(`acme-corp-${unique}`);
  await shot(tab, "1-organisation");
  const created = tab.waitForResponse((r) => r.url().endsWith("/api/v1/orgs") && r.request().method() === "POST");
  await tab.getByRole("button", { name: "Create", exact: true }).click();
  const orgId: string = (await (await created).json()).id;

  // Team is still the plan, though Enterprise comes first in the catalogue.
  await expect(tab).toHaveURL(/plan=team/);
  await expect(tab.getByRole("button", { pressed: true })).toContainText(/team/i);
  await tab.getByRole("button", { name: "Continue to payment" }).click();
  const [paddle] = await Promise.all([
    tab.context().waitForEvent("page"),
    tab.getByRole("link", { name: /Open secure payment page/ }).click(),
  ]);
  await expect(tab.getByText("Waiting for the payment.")).toBeVisible();
  await shot(tab, "2-waiting");

  await paymentArrives(orgId);
  await paddle.close();
  await expect(tab.getByText(/Payment received/)).toBeVisible();

  await shot(tab, "3-paid");

  // Paid, and still on Free: the server gives nobody a seat.
  await tab.getByRole("link", { name: "Vaults", exact: true }).click();
  await expect(tab.getByText(/on the free plan/)).toBeVisible();
  await tab.getByRole("link", { name: "Billing", exact: true }).click();
  await tab.getByRole("button", { name: "Use a seat myself" }).click();
  await expect(tab.getByText("Nobody is using this plan yet")).toBeHidden();
  await tab.getByRole("link", { name: "Vaults", exact: true }).click();
  await expect(tab.getByText(/on the team plan/)).toBeVisible();

  // Fails if something covers it: this account's long address once did.
  await tab.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(tab).toHaveURL(/\/settings\//);
});

test("an address the person typed is not replaced by the suggestion", async ({ page }) => {
  await viaLocalServer(page);
  await page.goto("/register/");
  const tab = await registerAndSignIn(page);
  await expect(tab).toHaveURL(/\/vaults\/$/, { timeout: 60_000 });
  await tab.getByRole("link", { name: "Organizations" }).click();
  await tab.getByLabel("Address").fill("my-own");
  await tab.getByLabel("Organisation name").pressSequentially("Acme");
  await expect(tab.getByLabel("Address")).toHaveValue("my-own");
});

test("after ten minutes it stops asking, and can be asked again", async ({ page }) => {
  await viaLocalServer(page);
  await page.goto("/register/?next=%2Fbilling%2F%3Fplan%3Dteam");
  const tab = await registerAndSignIn(page, (t) => t.clock.install());
  await tab.getByLabel("Organisation name").fill(`Slow Payer ${randomUUID().slice(0, 8)}`);
  const created = tab.waitForResponse((r) => r.url().endsWith("/api/v1/orgs") && r.request().method() === "POST");
  await tab.getByRole("button", { name: "Create", exact: true }).click();
  const orgId: string = (await (await created).json()).id;
  await tab.getByRole("button", { name: "Continue to payment" }).click();
  await tab.getByRole("link", { name: /Open secure payment page/ }).click();
  await expect(tab.getByText("Waiting for the payment.")).toBeVisible();

  await tab.clock.fastForward("10:01");
  await expect(tab.getByText("No payment has arrived yet.")).toBeVisible();
  await paymentArrives(orgId);
  await tab.getByRole("button", { name: "Check again" }).click();
  await expect(tab.getByText(/Payment received/)).toBeVisible();
});
