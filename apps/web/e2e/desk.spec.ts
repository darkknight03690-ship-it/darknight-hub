import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const artifactDir = process.env.PROOF_DIR ?? "/opt/cursor/artifacts";

async function shot(page: Page, name: string, fullPage = false) {
  fs.mkdirSync(artifactDir, { recursive: true });
  await page.screenshot({ path: path.join(artifactDir, `${name}.png`), fullPage });
}

const email = process.env.E2E_EMAIL ?? "night.e2e@example.invalid";
const password = process.env.E2E_PASSWORD ?? "NightDesk-E2E-Pass-9";

test.describe("Night Desk", () => {
  test("signs in and shows the feed, tools, library, agents and apps", async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password (optional)").fill(password);
    await page.getByRole("button", { name: "Sign in with password" }).click();
    await page.waitForURL(/\/(home|onboarding)/, { timeout: 20_000 });
    if (page.url().includes("onboarding")) {
      await page.getByLabel("Name").fill("Night E2E");
      await page.getByRole("button", { name: "Continue to the feed" }).click();
    }
    await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
    await expect(page.getByText("EXAMPLE:").first()).toBeVisible();
    await shot(page, "home-feed");

    await page.goto("/library?region=KSA");
    await expect(page.getByRole("heading", { name: "Knowledge library" })).toBeVisible();
    await expect(page.getByText("Saudi Vision 2030")).toBeVisible();
    await shot(page, "library-ksa");

    await page.goto("/tools");
    await expect(page.getByRole("heading", { name: "Solution tools" })).toBeVisible();
    const tools = [
      ["SOP development", /EXAMPLE: Close-of-play/],
      ["Enterprise risk management", /EXAMPLE: North Lantern ERM/],
      ["Governance", /EXAMPLE: Audit committee/],
      ["Data, digital and AI", /EXAMPLE: AI use register/],
      ["Internal audit", /EXAMPLE: FY26/],
      ["ICOFR", /EXAMPLE: ICOFR/],
      ["SOX", /EXAMPLE: SOX/],
      ["Financial crime", /EXAMPLE: Investigations/],
      ["AML", /EXAMPLE: Customer risk/],
      ["Testing of controls", /EXAMPLE: Control testing/],
    ] as const;
    for (const [name, project] of tools) {
      await page.goto("/tools");
      await page.getByRole("link", { name }).click();
      await expect(page.getByRole("heading", { name })).toBeVisible();
      await page.getByRole("link", { name: project }).click();
      await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Export PDF" })).toBeVisible();
      if (name === "Enterprise risk management") {
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          page.getByRole("button", { name: "Export PDF" }).click(),
        ]);
        expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
      }
      await shot(page, `tool-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
    }

    await page.goto("/agents");
    await expect(page.getByRole("heading", { name: "AI agents" })).toBeVisible();
    await page.getByRole("link", { name: "Lantern Agent" }).click();
    await expect(page.getByText("AI agent")).toBeVisible();
    await page.getByRole("link", { name: "Run log" }).click();
    await expect(page.getByRole("heading", { name: "Agent run log" })).toBeVisible();
    await expect(page.getByText(/done|queued|running|provider=mock/i).first()).toBeVisible();

    await page.goto("/apps");
    await expect(page.getByRole("heading", { name: "App directory" })).toBeVisible();
    await page.getByRole("link", { name: "Night clock" }).click();
    await expect(page.locator("iframe[title='Sandboxed Night Desk app']")).toBeVisible();

    await page.goto("/news?region=ksa");
    await expect(page.getByRole("heading", { name: "News hub" })).toBeVisible();
    await expect(page.getByText(/Original article|No cached items yet/).first()).toBeVisible({ timeout: 10_000 });
    await shot(page, "news-hub");
  });
});
