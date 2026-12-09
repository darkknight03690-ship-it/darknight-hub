import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

const artifactDir = process.env.PROOF_DIR ?? "/opt/cursor/artifacts";
const email = process.env.E2E_EMAIL ?? "night.e2e@example.invalid";
const password = process.env.E2E_PASSWORD ?? "NightDesk-E2E-Pass-9";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function shot(page: Page, name: string) {
  fs.mkdirSync(artifactDir, { recursive: true });
  await page.screenshot({ path: path.join(artifactDir, `${name}.png`), fullPage: true });
}

async function signIn(page: Page, user = email) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user);
  await page.getByLabel("Password (optional)").fill(password);
  await page.getByRole("button", { name: "Sign in with password" }).click();
  await page.waitForURL(/\/(home|onboarding)/, { timeout: 30_000, waitUntil: "domcontentloaded" });
  if (page.url().includes("onboarding")) {
    await page.getByLabel("Name").fill("Night E2E");
    await page.getByRole("button", { name: "Continue to the feed" }).click();
  }
  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible({ timeout: 20_000 });
}

test.describe("Profile, About and Messenger", () => {
  test("landing pain points are readable at 360 and 1920", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await expect(page.getByText("For the consultants, by the consultants")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Finish the pack/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Find a peer fast" })).toBeVisible();
    await expect(page.getByText(/prototype/i)).toHaveCount(0);
    await shot(page, "landing-360");
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/");
    await shot(page, "landing-1920");
  });

  test("consultant profile, about, messenger and responsive layouts", async ({ page, browser }) => {
    test.setTimeout(180_000);
    await signIn(page);

    await expect(page.getByText(/example content/i)).toHaveCount(0);
    await expect(page.getByText(/prototype/i)).toHaveCount(0);

    await page.goto("/u/night-e2e");
    await expect(page.getByRole("heading", { name: /Night E2E/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Edit profile" })).toBeVisible();
    await expect(page.getByText("Riyadh", { exact: true })).toBeVisible();
    await shot(page, "profile-header");

    await expect(page.getByText(/Closing the Riyadh desk/)).toBeVisible();
    await shot(page, "profile-posts");

    await page.getByRole("link", { name: "About" }).click();
    await expect(page.getByRole("heading", { name: "Summary" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Experience" })).toBeVisible();
    await expect(page.getByText("EXAMPLE: North Lantern Holdings")).toBeVisible();
    await shot(page, "profile-about");

    await page.goto("/u/lena-marsh");
    await page.getByRole("button", { name: "Message" }).click();
    await page.waitForURL(/\/messages\//, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Lena Marsh" })).toBeVisible();
    await shot(page, "messenger-from-profile");

    await expect(page.getByText("Seen").first()).toBeVisible();
    const file = path.join(artifactDir, "chat-dot.png");
    fs.writeFileSync(file, png);
    await page.locator('input[type="file"]').setInputFiles(file);
    await expect(page.getByTestId("pending-attachments")).toHaveText(/Ready to send: chat-dot\.png/, { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
    const note = `EXAMPLE: attaching the SOP tracker ${Date.now()}`;
    await page.getByLabel("Message").fill(note);
    await page.getByRole("button", { name: "Send" }).click();
    const sent = page.getByRole("paragraph").filter({ hasText: note });
    await expect(sent).toBeVisible({ timeout: 15_000 });
    await expect(sent.locator("xpath=..").getByRole("button", { name: "chat-dot.png" })).toBeVisible();
    await shot(page, "messenger-attachment");

    const lena = await browser.newContext();
    const lenaPage = await lena.newPage();
    await signIn(lenaPage, "lena.marsh@example.invalid");
    await lenaPage.goto(page.url());
    await lenaPage.getByLabel("Message").pressSequentially("typing from Lena", { delay: 20 });
    await expect(page.getByText(/is typing/)).toBeVisible({ timeout: 10_000 });
    await shot(page, "messenger-typing-seen");
    await lena.close();

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/home");
    await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
    await shot(page, "home-360");
    await page.goto("/messages");
    await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
    await shot(page, "messenger-mobile-list");
    await page.getByRole("link", { name: /Lena Marsh/ }).first().click();
    await expect(page.getByRole("link", { name: "Back to conversations" })).toBeVisible();
    await shot(page, "messenger-mobile-thread");
    await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();

    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto("/u/night-e2e");
    await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
    await shot(page, "profile-768");
    await page.goto("/messages/d6000001-0001-4000-8000-000000000001");
    await expect(page.getByRole("link", { name: "Back to conversations" })).toBeVisible();
    await shot(page, "messenger-768");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/home");
    await shot(page, "home-1280");
    await page.goto("/messages/d6000001-0001-4000-8000-000000000001");
    await shot(page, "messenger-split");

    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/u/night-e2e?tab=about");
    await shot(page, "profile-about-1920");
  });

  test("axe has no serious or critical issues on home, profile and chat", async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page);
    const pages = ["/home", "/u/night-e2e", "/u/night-e2e?tab=about", "/messages/d6000001-0001-4000-8000-000000000001"];
    const report: { url: string; violations: { id: string; impact: string | null; description: string }[] }[] = [];
    for (const href of pages) {
      await page.goto(href);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      report.push({
        url: href,
        violations: serious.map((v) => ({ id: v.id, impact: v.impact ?? null, description: v.description })),
      });
      expect(serious, `${href} axe serious`).toEqual([]);
    }
    fs.mkdirSync(artifactDir, { recursive: true });
    fs.writeFileSync(path.join(artifactDir, "axe-report.json"), JSON.stringify(report, null, 2));
  });
});
