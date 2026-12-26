import { expect, test } from "@playwright/test";
import { registerAndSignIn, viaLocalServer } from "./helpers";

const SECRET = "Vq8xT2mLr9KpZw4N-not-a-real-secret";

test("a value goes up encrypted and comes back readable", async ({ page }) => {
  await viaLocalServer(page);
  await page.goto("/register/");
  const tab = await registerAndSignIn(page);
  await expect(tab).toHaveURL(/\/vaults\/$/, { timeout: 60_000 });

  const sent: string[] = [];
  tab.on("request", (r) => sent.push(r.postData() ?? ""));

  await tab.getByRole("button", { name: "New vault" }).first().click();
  await tab.locator("#vault-name").fill("my-app");
  await tab.locator("#vault-name").press("Enter");
  await tab.getByRole("link", { name: /my-app/ }).first().click();
  await expect(tab).toHaveURL(/\/vaults\/detail\//);

  await tab.getByLabel("Or paste the contents").fill(`PORT=3000\nAPI_KEY=${SECRET}\n`);
  await tab.getByRole("button", { name: /^(Encrypt|Push)/ }).click();
  await tab.getByRole("button", { name: "Open", exact: true }).click();
  await tab.getByRole("button", { name: "Reveal all" }).click();
  await expect(tab.getByText(SECRET).first()).toBeVisible();

  const all = sent.join("\n");
  expect(all).toContain("API_KEY"); // names are visible to the server, as we say
  expect(all).not.toContain(SECRET);
  expect(all).not.toContain(Buffer.from(SECRET).toString("base64").slice(0, 20));
});
