import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";

const ART = process.env.JOIN_E2E_ART || "test-results/join-e2e";
mkdirSync(ART, { recursive: true });

test.describe("data-demo sweep D1–D7", function () {
  test("four audited pages have no data-demo and no demo-note", async function ({ page }, testInfo) {
    if (testInfo.project.name !== "desktop") test.skip();
    const urls = ["/index.html", "/toolkit.html", "/community.html", "/library.html"];
    for (const url of urls) {
      await page.goto(url);
      await expect(page.locator("[data-demo]"), url).toHaveCount(0);
      await expect(page.locator("#demo-note"), url).toHaveCount(0);
    }
  });

  test("D1 join form submits on Enter and shows consent", async function ({ page }, testInfo) {
    if (testInfo.project.name !== "desktop") test.skip();
    await fetch("http://127.0.0.1:3001/api/_test/reset", { method: "POST" });
    await page.goto("/index.html#join");
    const form = page.getByRole("form", { name: "Join the desk" });
    await expect(form).toBeVisible();
    await expect(form.locator('button[type="submit"]')).toHaveCount(1);
    await expect(page.locator(".join-privacy")).toContainText("By joining you agree");
    await expect(page.locator(".join-privacy a[href='privacy.html']")).toBeVisible();
    await page.locator("#join-email").fill("enter-key@example.com");
    await page.locator("#join-email").press("Enter");
    await expect(page.locator("#join-status")).toContainText("Check your inbox");
    await page.screenshot({ path: ART + "/d1-enter-1440.png", fullPage: true });
  });

  test("D2–D5 toolkit actions", async function ({ page }, testInfo) {
    if (testInfo.project.name !== "desktop") test.skip();
    await page.goto("/toolkit.html?id=steerco-pack");
    const adapt = page.getByRole("link", { name: "Adapt this toolkit" });
    await expect(adapt).toHaveAttribute("href", "about.html#contribute");
    await expect(page.getByRole("button", { name: "Download" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Download" })).toHaveCount(0);
    await expect(page.getByText("Light a lantern")).toHaveCount(0);
    await expect(page.locator("#reply")).toHaveCount(0);
    await expect(page.locator("textarea")).toHaveCount(0);
    const issue = page.locator("#tk-discuss-link");
    await expect(issue).toBeVisible();
    await expect(issue).toHaveAttribute("href", /github\.com\/darkknight03690-ship-it\/darknight-hub\/issues\/new/);
    await expect(page.getByText("(sample)").first()).toBeVisible();
    await page.screenshot({ path: ART + "/d2-d5-toolkit-1440.png", fullPage: true });
  });

  test("D6 community discussion opens GitHub issues", async function ({ page }, testInfo) {
    if (testInfo.project.name !== "desktop") test.skip();
    await page.goto("/community.html");
    const start = page.getByRole("link", { name: "Start a discussion" });
    await expect(start).toHaveAttribute("href", /github\.com\/darkknight03690-ship-it\/darknight-hub\/issues\/new/);
    await expect(page.locator("[data-demo]")).toHaveCount(0);
    await page.screenshot({ path: ART + "/d6-community-1440.png", fullPage: true });
  });

  test("D7 library Read is an inert span", async function ({ page }, testInfo) {
    if (testInfo.project.name !== "desktop") test.skip();
    await page.goto("/library.html");
    const reads = page.locator("span.link.is-inert", { hasText: "Read (example)" });
    await expect(reads).toHaveCount(6);
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await page.screenshot({ path: ART + "/d7-library-1440.png", fullPage: true });
  });
});
