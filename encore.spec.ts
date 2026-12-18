import { test, expect, type Page } from "@playwright/test";
test.use({
  channel: "chrome",
  baseURL: "http://localhost:5173",
  viewport: { width: 1360, height: 900 },
});
test.setTimeout(150000);
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(25000);
});
async function auth(page: Page, role: string) {
  await page.waitForURL("http://localhost:9090/**");
  await page.locator("#username").fill(role);
  await page.locator("#password").fill("Demo-local-123");
  await page.locator("#kc-login").click();
  await page.getByRole("button", { name: "Sign out" }).waitFor();
}
test("catalog is responsive", async ({ page }) => {
  await page.goto("/");
  await page.locator(".card").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/home.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/mobile.png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.locator(".save").first().click();
  await page.getByLabel("Menu").click();
  await page.getByText("Saved", { exact: true }).click();
  await expect(page.locator(".card")).toHaveCount(1);
});
test("organizer can open own sales and is blocked from staff tools", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  await auth(page, "organizer");
  await page.locator("a.panel").first().click();
  await page.getByText(/Gross ·/).waitFor();
  await page.goto("/dashboard/validate-qr");
  await page.getByText("Access restricted").waitFor();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in" }).waitFor();
});
test("attendee checkout and staff admission", async ({ page, browser }) => {
  await page.goto("/");
  await page.getByText("Get tickets").click();
  await page.getByText("Sign in to book").first().click();
  await auth(page, "attendee");
  await page.getByText("Confirm ticket").click();
  await page.locator(".pass svg").waitFor();
  const id = await page.locator("code").innerText();
  const staff = await browser.newPage();
  try {
    await staff.goto("http://localhost:5173/");
    await staff.getByRole("button", { name: "Sign in" }).click();
    await auth(staff, "staff");
    for (const result of [
      "Guest admitted",
      "Ticket already used or inactive",
    ]) {
      await staff.locator("input[name=value]").fill(id);
      await staff.getByText("Check in guest").click();
      await staff.getByText(result).waitFor();
      await staff.getByText("Check next ticket").click();
    }
    await page.getByText("Refresh status").click();
    await page.getByText("USED", { exact: true }).waitFor();
  } finally {
    await staff.close();
  }
});

test("organizer publishes, edits pricing and cancels a new event", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in" }).click();
  await auth(page, "organizer");
  await page.getByText("New event").click();
  await page.getByLabel("Event name").fill("Browser test " + Date.now());
  await page.getByLabel("Venue", { exact: true }).fill("Demo hall");
  const day = (days: number) =>
    new Date(Date.now() + days * 86400000).toISOString().slice(0, 16);
  await page.getByLabel("Starts").fill(day(80));
  await page.getByLabel("Ends").fill(day(81));
  await page.getByText("Create draft").click();
  await page.getByLabel("Ticket name").fill("Test pass");
  await page.getByLabel("Price").fill("250");
  await page.getByLabel("Capacity").fill("10");
  await page.getByRole("button", { name: "Add ticket type" }).click();
  await page.getByText("10 remaining").waitFor();
  await page.getByLabel("Price").first().fill("300");
  const updated = page.waitForResponse(
    (res) =>
      res.url().includes("/ticket-types/") && res.request().method() === "PUT",
  );
  await page.getByText("Update type").click();
  expect((await updated).ok()).toBeTruthy();
  await page.getByText("Publish event").click();
  await page.getByText("PUBLISHED", { exact: true }).waitFor();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Cancel event").click();
  await page.getByText("CANCELLED", { exact: true }).waitFor();
});
