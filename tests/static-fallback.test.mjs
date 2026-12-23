import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("empty config.js means Pages keeps using data.js", () => {
  const config = readFileSync(join(root, "config.js"), "utf8");
  assert.match(config, /supabaseUrl:\s*""/);
  assert.match(config, /supabaseAnonKey:\s*""/);
  assert.match(readFileSync(join(root, "js/boot.js"), "utf8"), /configIsLive/);
  assert.match(readFileSync(join(root, "js/boot.js"), "utf8"), /startApp/);
});

// Catalogue pages that switch from data.js to live Supabase when config.js is filled.
// 404, join confirm/unsub/admin, and legal/docs pages use data-page for layout only.
const cataloguePages = new Set([
  "index.html",
  "toolkits.html",
  "toolkit.html",
  "insights.html",
  "article.html",
  "library.html",
  "community.html",
  "contributor.html",
  "discussion.html",
  "account.html",
  "admin.html",
  "submit.html",
  "about.html"
]);

test("HTML pages load config, data.js and the module boot", () => {
  const html = readdirSync(root).filter((f) => f.endsWith(".html") && f !== "classic");
  const pages = html.filter((f) => cataloguePages.has(f));
  assert.ok(pages.length >= 9);
  for (const f of pages) {
    const src = readFileSync(join(root, f), "utf8");
    assert.match(src, /src="config\.js"/, f);
    assert.match(src, /src="data\.js"/, f);
    assert.match(src, /src="app\.js"/, f);
    assert.match(src, /type="module" src="js\/boot\.js"/, f);
  }
});
