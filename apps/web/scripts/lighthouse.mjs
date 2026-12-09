import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const origin = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = process.env.PROOF_DIR ?? "/opt/cursor/artifacts";
const email = process.env.E2E_EMAIL ?? "night.e2e@example.invalid";
const password = process.env.E2E_PASSWORD ?? "NightDesk-E2E-Pass-9";

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${origin}/login`);
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password (optional)").fill(password);
await page.getByRole("button", { name: "Sign in with password" }).click();
await page.waitForURL(/\/(home|onboarding)/, { timeout: 20_000 });
if (page.url().includes("onboarding")) {
  await page.getByLabel("Name").fill("Night E2E");
  await page.getByRole("button", { name: "Continue to the feed" }).click();
}
const cookies = await page.context().cookies();
await browser.close();
const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

const chrome = await chromeLauncher.launch({
  chromePath: chromium.executablePath(),
  chromeFlags: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
});
const paths = [
  { name: "home", url: `${origin}/home` },
  { name: "profile", url: `${origin}/u/night-e2e` },
  { name: "chat", url: `${origin}/messages/d6000001-0001-4000-8000-000000000001` },
];
const summary = [];
for (const item of paths) {
  const result = await lighthouse(item.url, {
    port: chrome.port,
    output: "json",
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    extraHeaders: { Cookie: cookieHeader },
    preset: "desktop",
    disableStorageReset: true,
  });
  const cats = result?.lhr.categories ?? {};
  const scores = {
    name: item.name,
    url: item.url,
    performance: Math.round((cats.performance?.score ?? 0) * 100),
    accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
    bestPractices: Math.round((cats["best-practices"]?.score ?? 0) * 100),
    seo: Math.round((cats.seo?.score ?? 0) * 100),
  };
  summary.push(scores);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `lighthouse-${item.name}.json`), JSON.stringify(scores, null, 2));
}
fs.writeFileSync(path.join(outDir, "lighthouse-summary.json"), JSON.stringify(summary, null, 2));
await chrome.kill();
console.log(JSON.stringify(summary, null, 2));
const low = summary.flatMap((row) =>
  ["performance", "accessibility", "bestPractices", "seo"].filter((key) => row[key] < 90).map((key) => `${row.name}.${key}=${row[key]}`),
);
if (low.length) {
  console.error("Lighthouse below 90:", low.join(", "));
  process.exit(1);
}
