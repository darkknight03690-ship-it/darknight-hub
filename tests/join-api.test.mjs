import test from "node:test";
import assert from "node:assert/strict";
import { createHandlers } from "../lib/join/handlers.js";
import { createMailer } from "../lib/join/mailer.js";
import { createPgliteStore } from "../lib/join/store.js";

process.env.JOIN_TOKEN_SECRET = "test-token-secret";
process.env.JOIN_ADMIN_TOKEN = "test-admin-token";
process.env.SITE_URL = "http://127.0.0.1:8000";
process.env.JOIN_RATE_IP_MAX = "8";
process.env.JOIN_RATE_EMAIL_MAX = "3";
process.env.JOIN_RATE_WINDOW_SECONDS = "3600";

function req(path, init) {
  const headers = Object.assign({ origin: "http://127.0.0.1:8000" }, (init && init.headers) || {});
  return new Request("http://127.0.0.1:3001" + path, Object.assign({}, init, { headers }));
}

async function setup() {
  const store = await createPgliteStore();
  const mailer = createMailer({ driver: "memory" });
  const handlers = createHandlers({ store, mailer });
  return { store, mailer, handlers };
}

test("submit lands as pending and sends a confirmation email", async function () {
  const { store, mailer, handlers } = await setup();
  const res = await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://127.0.0.1:8000" },
    body: JSON.stringify({ email: "first@example.com", company_website: "" })
  }));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.code, "check_inbox");
  const rows = await store.listSignups();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].email_norm, "first@example.com");
  assert.equal(rows[0].status, "pending");
  assert.equal(mailer.mailbox.length, 1);
  assert.match(mailer.mailbox[0].text, /confirm\.html\?token=/);
});

test("confirmation link marks the row confirmed", async function () {
  const { store, mailer, handlers } = await setup();
  await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "two@example.com" })
  }));
  const token = mailer.mailbox[0].text.match(/confirm\.html\?token=([^\s]+)/)[1];
  const res = await handlers.handleConfirm(req("/api/confirm", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: decodeURIComponent(token) })
  }));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.code, "confirmed");
  const rows = await store.listSignups();
  assert.equal(rows[0].status, "confirmed");
});

test("duplicate submit is idempotent and does not enumerate", async function () {
  const { store, mailer, handlers } = await setup();
  const payload = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "dup@example.com" })
  };
  const first = await handlers.handleJoin(req("/api/join", payload));
  const token = mailer.mailbox[0].text.match(/confirm\.html\?token=([^\s]+)/)[1];
  await handlers.handleConfirm(req("/api/confirm", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: decodeURIComponent(token) })
  }));
  const second = await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "dup@example.com" })
  }));
  assert.equal(first.status, 200);
  assert.equal((await first.json()).code, "check_inbox");
  assert.equal(second.status, 200);
  assert.equal((await second.json()).code, "check_inbox");
  const rows = await store.listSignups();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "confirmed");
  assert.match(mailer.mailbox[mailer.mailbox.length - 1].subject, /already/i);
});

test("honeypot discards without writing a row", async function () {
  const { store, mailer, handlers } = await setup();
  const res = await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "bot@example.com", company_website: "https://spam.example" })
  }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).code, "check_inbox");
  assert.equal((await store.listSignups()).length, 0);
  assert.equal(mailer.mailbox.length, 0);
});

test("invalid email is rejected", async function () {
  const { handlers } = await setup();
  const res = await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "not-an-email" })
  }));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).code, "invalid_email");
});

test("rate limit trips per email", async function () {
  const { handlers } = await setup();
  const prevEmail = process.env.JOIN_RATE_EMAIL_MAX;
  const prevIp = process.env.JOIN_RATE_IP_MAX;
  process.env.JOIN_RATE_EMAIL_MAX = "2";
  process.env.JOIN_RATE_IP_MAX = "50";
  try {
    let last;
    for (let i = 0; i < 3; i++) {
      last = await handlers.handleJoin(req("/api/join", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.9" },
        body: JSON.stringify({ email: "rate@example.com" })
      }));
    }
    assert.equal(last.status, 429);
    assert.equal((await last.json()).code, "rate_limited");
  } finally {
    process.env.JOIN_RATE_EMAIL_MAX = prevEmail;
    process.env.JOIN_RATE_IP_MAX = prevIp;
  }
});

test("admin export requires the bearer token", async function () {
  const { handlers } = await setup();
  await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "admin@example.com" })
  }));
  const denied = await handlers.handleAdminExport(req("/api/admin/export"));
  assert.equal(denied.status, 401);
  const allowed = await handlers.handleAdminExport(req("/api/admin/export", {
    headers: { authorization: "Bearer test-admin-token" }
  }));
  assert.equal(allowed.status, 200);
  const csv = await allowed.text();
  assert.match(csv, /admin@example.com/);
  assert.match(csv, /email,status/);
});

test("unsubscribe works from the emailed token", async function () {
  const { store, mailer, handlers } = await setup();
  await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "leave@example.com" })
  }));
  const token = mailer.mailbox[0].text.match(/unsubscribed\.html\?token=([^\s]+)/)[1];
  const res = await handlers.handleUnsubscribe(req("/api/unsubscribe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: decodeURIComponent(token) })
  }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).code, "unsubscribed");
  assert.equal((await store.listSignups())[0].status, "unsubscribed");
});
