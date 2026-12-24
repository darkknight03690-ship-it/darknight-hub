import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { readFileSync } from "node:fs";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const CATALOGUE = [
  { file: "index.html", selector: "#featured .card" },
  { file: "toolkits.html", selector: "#results .card" },
  { file: "library.html", selector: "#pubs .card" },
  { file: "insights.html", selector: "#all-insights .card" },
  { file: "community.html", selector: "#all-discussions .card" },
];

function startStaticServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    let rel = decodeURIComponent(url.pathname);
    if (rel === "/") rel = "/index.html";
    const file = join(root, rel.replace(/^\/+/, ""));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

test("empty config.js keeps Pages on data.js", () => {
  const config = readFileSync(join(root, "config.js"), "utf8");
  assert.match(config, /supabaseUrl:\s*""/);
  assert.match(config, /supabaseAnonKey:\s*""/);
});

test("catalogue pages render cards with empty config.js", async (t) => {
  const appJs = readFileSync(join(root, "app.js"), "utf8");
  assert.match(appJs, /function start\s*\(/);
  assert.match(appJs, /if\s*\(\s*started\s*\)\s*return/);
  assert.match(appJs, /window\.NDApp\s*=/);
  assert.match(appJs, /function autoStart/);
  assert.match(appJs, /if\s*\(\s*window\.__ND_MODULE_OK\s*\)\s*return/);
  const boot = readFileSync(join(root, "js/boot.js"), "utf8");
  assert.match(boot, /if\s*\(\s*window\.__ND_BOOTED\s*\)\s*return/);
  assert.match(boot, /NDApp\.start/);

  const { server, origin } = await startStaticServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());

  for (const pageSpec of CATALOGUE) {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.goto(`${origin}/${pageSpec.file}`, { waitUntil: "networkidle" });
    await page.waitForFunction(
      (sel) => document.querySelectorAll(sel).length > 0,
      pageSpec.selector,
      { timeout: 8000 },
    );
    const ndApp = await page.evaluate(() => typeof window.NDApp);
    const cardCount = await page.locator(pageSpec.selector).count();
    const startedTwice = await page.evaluate(() => Boolean(window.__ND_BOOTED) && typeof window.NDApp?.start === "function");
    await page.close();
    assert.equal(ndApp, "object", `${pageSpec.file} window.NDApp`);
    assert.equal(errors.length, 0, `${pageSpec.file} page errors: ${errors.join("; ")}`);
    assert.ok(cardCount > 0, `${pageSpec.file} rendered ${cardCount} cards`);
    assert.ok(startedTwice, `${pageSpec.file} app started`);
    console.log(`${pageSpec.file}: ${cardCount} cards`);
  }
});
