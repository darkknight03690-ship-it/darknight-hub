import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const ART = process.env.JOIN_E2E_ART || "test-results/join-e2e";
mkdirSync(ART, { recursive: true });

async function shot(page, name) {
  const file = ART + "/" + name + ".png";
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

async function mailbox() {
  const res = await fetch("http://127.0.0.1:3001/api/_test/mailbox");
  return res.json();
}

async function signups() {
  const res = await fetch("http://127.0.0.1:3001/api/_test/signups");
  return res.json();
}

test.describe("Join the desk", function () {
  test("default, invalid, honeypot, success, confirm, duplicate, error, dock", async function ({ page }, testInfo) {
    const w = testInfo.project.name === "mobile" ? "390" : "1440";
    await fetch("http://127.0.0.1:3001/api/_test/reset", { method: "POST" });
    const honeyEmail = "honey-" + w + "@example.com";
    const joinEmail = "desk+" + w + "@example.com";

    await page.goto("/index.html#join");
    await expect(page.getByRole("form", { name: "Join the desk" })).toBeVisible();
    await shot(page, "default-" + w);

    if (testInfo.project.name === "mobile") {
      const dock = page.locator(".dock");
      await expect(dock).toBeVisible();
      await shot(page, "dock-" + w);
    }

    await page.locator("#join-email").fill("not-an-email");
    await page.getByRole("button", { name: "Join the desk" }).click();
    await expect(page.locator("#join-status")).toContainText("valid work email");
    await shot(page, "invalid-" + w);

    await page.locator("#join-email").fill(honeyEmail);
    await page.locator("#join-company").evaluate(function (el) { el.value = "https://spam.example"; });
    await page.getByRole("button", { name: "Join the desk" }).click();
    await expect(page.locator("#join-status")).toContainText("Check your inbox");
    const afterHoney = await signups();
    expect(afterHoney.rows.some(function (r) { return r.email_norm === honeyEmail; })).toBeFalsy();

    await page.reload();
    await page.goto("/index.html#join");
    await page.locator("#join-email").fill(joinEmail);
    await page.getByRole("button", { name: "Join the desk" }).click();
    await expect(page.locator("#join-status")).toContainText("Check your inbox");
    await expect(page.locator("form.join-form")).toBeHidden();
    await shot(page, "check-inbox-" + w);
    await shot(page, "success-" + w);

    const stored = await signups();
    const row = stored.rows.find(function (r) { return r.email_norm === "desk+" + w.toLowerCase() + "@example.com"; });
    expect(row).toBeTruthy();
    expect(row.status).toBe("pending");
    writeFileSync(ART + "/signup-row-" + w + ".json", JSON.stringify(row, null, 2));

    const mail = await mailbox();
    const msg = mail.messages.filter(function (m) { return m.to.indexOf("desk+" + w) !== -1; }).pop();
    expect(msg).toBeTruthy();
    const token = msg.text.match(/confirm\.html\?token=([^\s]+)/)[1];
    await page.goto("/confirm.html?token=" + token);
    await expect(page.locator("#confirm-status")).toContainText("Confirm this is your email");
    await expect(page.locator("#confirm-btn")).toBeVisible();
    await shot(page, "confirm-prompt-" + w);
    await page.locator("#confirm-btn").click();
    await expect(page.locator("#confirm-status")).toContainText("You are on the desk");
    await shot(page, "confirmed-" + w);

    const confirmed = await signups();
    const confirmedRow = confirmed.rows.find(function (r) { return r.email_norm === "desk+" + w.toLowerCase() + "@example.com"; });
    expect(confirmedRow.status).toBe("confirmed");

    await page.goto("/index.html#join");
    await page.locator("#join-email").fill(joinEmail);
    await page.getByRole("button", { name: "Join the desk" }).click();
    await expect(page.locator("#join-status")).toContainText("Check your inbox");
    await shot(page, "duplicate-" + w);

    await page.route("**/api/join", function (route) {
      return route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, code: "error", message: "Something went wrong. Try again." })
      });
    });
    await page.goto("/index.html?err=1#join");
    await expect(page.locator("form.join-form")).toBeVisible();
    await page.locator("#join-email").fill("error@example.com");
    await page.getByRole("button", { name: "Join the desk" }).click();
    await expect(page.locator("#join-status")).toContainText("Something went wrong");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await shot(page, "error-" + w);

    const denied = await page.request.get("http://127.0.0.1:3001/api/admin/export");
    expect(denied.status()).toBe(401);
    const allowed = await page.request.get("http://127.0.0.1:3001/api/admin/export", {
      headers: { Authorization: "Bearer local-dev-admin-token-not-for-production" }
    });
    expect(allowed.status()).toBe(200);
    expect(allowed.headers()["content-type"]).toMatch(/csv/);
    writeFileSync(ART + "/admin-export-" + w + ".csv", await allowed.text());
  });
});
