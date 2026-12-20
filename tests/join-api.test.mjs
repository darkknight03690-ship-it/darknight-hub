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

test("GET confirm is rejected so scanners cannot opt the address in", async function () {
  const { handlers } = await setup();
  const res = await handlers.handleConfirm(req("/api/confirm?token=abc", { method: "GET" }));
  assert.equal(res.status, 405);
});

test("resend and duplicate keep the same unsubscribe token", async function () {
  const { store, mailer, handlers } = await setup();
  const payload = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "stable@example.com" })
  };
  await handlers.handleJoin(req("/api/join", payload));
  const firstUnsub = mailer.mailbox[0].text.match(/unsubscribed\.html\?token=([^\s]+)/)[1];
  await handlers.handleJoin(req("/api/join", payload));
  const resentUnsub = mailer.mailbox[1].text.match(/unsubscribed\.html\?token=([^\s]+)/)[1];
  const confirmToken = mailer.mailbox[1].text.match(/confirm\.html\?token=([^\s]+)/)[1];
  assert.equal(decodeURIComponent(resentUnsub), decodeURIComponent(firstUnsub));
  const confirmed = await handlers.handleConfirm(req("/api/confirm", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: decodeURIComponent(confirmToken) })
  }));
  assert.equal((await confirmed.json()).code, "confirmed");
  const again = await handlers.handleConfirm(req("/api/confirm", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: decodeURIComponent(confirmToken) })
  }));
  assert.equal(again.status, 200);
  assert.equal((await again.json()).code, "already");
  await handlers.handleJoin(req("/api/join", payload));
  const alreadyUnsub = mailer.mailbox[mailer.mailbox.length - 1].text.match(/unsubscribed\.html\?token=([^\s]+)/)[1];
  assert.equal(decodeURIComponent(alreadyUnsub), decodeURIComponent(firstUnsub));
  assert.equal((await store.listSignups())[0].status, "confirmed");
});

test("apostrophe local-part is accepted", async function () {
  const { store, handlers } = await setup();
  const res = await handlers.handleJoin(req("/api/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "o'brien@example.com" })
  }));
  assert.equal(res.status, 200);
  assert.equal((await store.listSignups())[0].email_norm, "o'brien@example.com");
});

test("admin export module resolves vercel-entry from api/admin", async function () {
  await assert.doesNotReject(function () {
    return import("../api/admin/export.js");
  });
});

test("missing supabase credentials throw a not-configured error", async function () {
  const { createSupabaseStore } = await import("../lib/join/store.js");
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    assert.throws(function () { createSupabaseStore(); }, /not configured/);
  } finally {
    if (prevUrl == null) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey == null) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test("already-blocked joins do not keep inserting rate events", async function () {
  const { store, handlers } = await setup();
  const prevEmail = process.env.JOIN_RATE_EMAIL_MAX;
  const prevIp = process.env.JOIN_RATE_IP_MAX;
  process.env.JOIN_RATE_EMAIL_MAX = "1";
  process.env.JOIN_RATE_IP_MAX = "50";
  try {
    const payload = {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.40" },
      body: JSON.stringify({ email: "blocked@example.com" })
    };
    const first = await handlers.handleJoin(req("/api/join", payload));
    assert.equal(first.status, 200);
    const second = await handlers.handleJoin(req("/api/join", payload));
    assert.equal(second.status, 429);
    const before = await store._db.query("select count(*)::int as n from public.desk_join_rate_events");
    await handlers.handleJoin(req("/api/join", payload));
    await handlers.handleJoin(req("/api/join", payload));
    const after = await store._db.query("select count(*)::int as n from public.desk_join_rate_events");
    assert.equal(after.rows[0].n, before.rows[0].n);
  } finally {
    process.env.JOIN_RATE_EMAIL_MAX = prevEmail;
    process.env.JOIN_RATE_IP_MAX = prevIp;
  }
});

test("createMailer requires MAIL_DRIVER outside test mode", async function () {
  const { createMailer } = await import("../lib/join/mailer.js");
  const prevDriver = process.env.MAIL_DRIVER;
  const prevTest = process.env.JOIN_TEST_MODE;
  delete process.env.MAIL_DRIVER;
  delete process.env.JOIN_TEST_MODE;
  try {
    assert.throws(function () { createMailer(); }, /MAIL_DRIVER/);
  } finally {
    if (prevDriver == null) delete process.env.MAIL_DRIVER;
    else process.env.MAIL_DRIVER = prevDriver;
    if (prevTest == null) delete process.env.JOIN_TEST_MODE;
    else process.env.JOIN_TEST_MODE = prevTest;
  }
});
