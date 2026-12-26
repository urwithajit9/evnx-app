import { expect, test as base, type Page } from "@playwright/test";

/** Every test fails on a script error or a CSP refusal, and none reaches the API. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, run) => {
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => {
      // The 404 test's own status, and the API calls this fixture aborts.
      const expected = /status of 404|net::ERR_FAILED/.test(m.text());
      if (m.type() === "error" && !expected) problems.push(m.text());
    });
    await page.route("https://api.evnx.dev/**", (r) => r.abort());
    await run(page);
    expect(problems).toEqual([]);
  },
});

const PAGES = [
  ["/login/", "Log in | evnx", "Welcome back"],
  ["/register/", "Create account | evnx", "Create your account"],
  ["/verify-email/", "Verify your email | evnx", "Check your inbox"],
  ["/undo-password-change/", "Undo a password change | evnx", null],
] as const;

for (const [path, title, heading] of PAGES) {
  test(`${path} renders and fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    if (heading) await expect(h1).toHaveText(heading);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(extra).toBeLessThanOrEqual(0);
  });
}

test("the theme follows the system, and a choice survives a reload", async ({ page }) => {
  const html = page.locator("html");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/login/");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).not.toHaveAttribute("data-theme");
  await page.getByRole("button", { name: /Switch to light theme/ }).click();
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("/ leads to sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login/");
});

test("a page that needs a sign-in asks for one", async ({ page }) => {
  await page.goto("/vaults/");
  await expect(page).toHaveURL(/\/login\//);
});

test("an unknown address gets the 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});

test("a master password can be shown, and starts hidden", async ({ page }) => {
  await page.goto("/register/");
  const field = page.getByLabel("Master password", { exact: true });
  await field.fill("correct horse battery");
  await expect(field).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).first().click();
  await expect(field).toHaveAttribute("type", "text");
  await expect(field).toHaveAttribute("spellcheck", "false");
});

test("no ?next= can lead off this site", async ({ page }) => {
  await page.goto("/selftest/redirect/");
  await expect(page.getByText(/cases refused or allowed correctly/)).toBeVisible();
});

test("a plan chosen on evnx.dev survives registering, with the real crypto", async ({ page, context }) => {
  test.slow(); // Argon2id, twice, on a shared runner.
  const password = "correct horse battery staple 7";
  let sent = "";
  await page.route("https://api.evnx.dev/api/v1/auth/register", async (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    sent = route.request().postData() ?? "";
    return route.fulfill({ status: 201, headers, json: { user_id: "u1", message: "ok" } });
  });

  await page.goto("/billing/?plan=team");
  await expect(page).toHaveURL("/login/?next=%2Fbilling%2F%3Fplan%3Dteam");
  await page.getByRole("link", { name: "Get started" }).click();
  await page.getByLabel("Email address").fill("Test@Example.com");
  await page.getByLabel("Master password", { exact: true }).fill(password);
  await page.getByLabel("Confirm master password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email\//, { timeout: 60_000 });

  // What the product promises: a verifier and a sealed key go up, the password does not.
  expect(sent).not.toContain(password);
  expect(sent).not.toContain(Buffer.from(password).toString("base64"));
  expect(JSON.parse(sent)).toMatchObject({
    email: "test@example.com",
    srp_verifier: expect.any(String),
    encrypted_private_key: expect.anything(),
  });

  // The verification email opens a new tab that knows nothing but its token.
  const later = await context.newPage();
  await later.goto("/login/");
  await expect(later.getByRole("link", { name: "Get started" })).toHaveAttribute(
    "href",
    "/register/?next=%2Fbilling%2F%3Fplan%3Dteam",
  );
});

test("an invitation's token is never stored", async ({ page }) => {
  test.slow();
  const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  await page.route("https://api.evnx.dev/**", (r) =>
    r.fulfill({ status: r.request().method() === "OPTIONS" ? 204 : 201, headers, json: { user_id: "u1", message: "ok" } }),
  );
  await page.goto(`/register/?next=${encodeURIComponent("/organizations/accept/?token=SECRET")}`);
  await page.getByLabel("Email address").fill("a@example.com");
  await page.getByLabel("Master password", { exact: true }).fill("correct horse battery staple 7");
  await page.getByLabel("Confirm master password").fill("correct horse battery staple 7");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email\//, { timeout: 60_000 });
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain("SECRET");
});
