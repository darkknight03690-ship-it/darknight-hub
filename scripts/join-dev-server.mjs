#!/usr/bin/env node
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHandlers } from "../lib/join/handlers.js";
import { createMailer } from "../lib/join/mailer.js";
import { openStore } from "../lib/join/store.js";
import { json } from "../lib/join/cors.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  text.split(/\r?\n/).forEach(function (line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eq = trimmed.indexOf("=");
    if (eq < 1) return;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null || process.env[key] === "") process.env[key] = value;
  });
}

loadEnvFile(join(ROOT, ".env.local"));
loadEnvFile(join(ROOT, ".env"));

if (!process.env.JOIN_TOKEN_SECRET) process.env.JOIN_TOKEN_SECRET = "local-dev-token-secret-not-for-production";
if (!process.env.JOIN_ADMIN_TOKEN) process.env.JOIN_ADMIN_TOKEN = "local-dev-admin-token-not-for-production";
if (!process.env.SITE_URL) process.env.SITE_URL = "http://127.0.0.1:8000";
if (!process.env.JOIN_STORE) process.env.JOIN_STORE = process.env.SUPABASE_URL ? "supabase" : "pglite";
if (!process.env.MAIL_DRIVER) process.env.MAIL_DRIVER = process.env.SUPABASE_URL ? "smtp" : "memory";
if (!process.env.MAIL_HOST) process.env.MAIL_HOST = "127.0.0.1";
if (!process.env.MAIL_PORT) process.env.MAIL_PORT = "54325";

const testMode = process.env.JOIN_TEST_MODE === "1";
const port = Number(process.env.JOIN_API_PORT || 3001);
const store = await openStore();
const mailer = createMailer();
const { handle } = createHandlers({ store, mailer });

function toWebRequest(req, body) {
  const host = req.headers.host || "127.0.0.1:" + port;
  const url = "http://" + host + req.url;
  const headers = new Headers();
  Object.keys(req.headers).forEach(function (key) {
    const value = req.headers[key];
    if (value == null) return;
    if (Array.isArray(value)) value.forEach(function (v) { headers.append(key, v); });
    else headers.set(key, String(value));
  });
  const method = req.method || "GET";
  const init = { method, headers };
  if (method !== "GET" && method !== "HEAD") init.body = body;
  return new Request(url, init);
}

async function send(res, response) {
  res.statusCode = response.status;
  response.headers.forEach(function (value, key) {
    res.setHeader(key, value);
  });
  res.end(Buffer.from(await response.arrayBuffer()));
}

const server = createServer(async function (req, res) {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const request = toWebRequest(req, body);
    const url = new URL(request.url);

    if (testMode && url.pathname === "/api/_test/mailbox") {
      await send(res, json(request, 200, { ok: true, messages: mailer.mailbox }));
      return;
    }
    if (testMode && url.pathname === "/api/_test/signups") {
      const rows = await store.listSignups();
      await send(res, json(request, 200, { ok: true, rows }));
      return;
    }
    if (url.pathname === "/api/health") {
      await send(res, json(request, 200, { ok: true, store: store.kind }));
      return;
    }
    if (testMode && url.pathname === "/api/_test/fail" && request.method === "POST") {
      await send(res, json(request, 500, { ok: false, code: "error", message: "Something went wrong. Try again." }));
      return;
    }
    if (testMode && url.pathname === "/api/_test/reset" && request.method === "POST") {
      if (store._db) {
        await store._db.exec("delete from public.desk_signups; delete from public.desk_join_rate_events;");
      }
      mailer.mailbox.length = 0;
      await send(res, json(request, 200, { ok: true }));
      return;
    }

    await send(res, await handle(request));
  } catch {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: false, code: "error", message: "Something went wrong. Try again." }));
  }
});

server.listen(port, "127.0.0.1", function () {
  process.stdout.write("join-api http://127.0.0.1:" + port + " store=" + store.kind + " mail=" + mailer.driver + "\n");
});
