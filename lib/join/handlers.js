import { corsHeaders, json, preflight, redirect } from "./cors.js";
import { clientIp, readJsonOrForm, siteUrl, wantsHtml } from "./http.js";
import { honeypotFilled, validateEmail } from "./validate.js";
import { hashRateKey, hashToken, newToken, safeEqual, unsubTokenForEmail } from "./tokens.js";
import { buildAlreadyEmail, buildConfirmEmail } from "./mailer.js";
import { isUniqueConflict } from "./store.js";

function envInt(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function tokenSecret() {
  const secret = process.env.JOIN_TOKEN_SECRET;
  if (!secret) throw new Error("JOIN_TOKEN_SECRET is not configured");
  return secret;
}

function adminToken() {
  return process.env.JOIN_ADMIN_TOKEN || "";
}

function confirmTtlMs() {
  return envInt("JOIN_CONFIRM_TTL_SECONDS", 48 * 60 * 60) * 1000;
}

function rateWindowMs() {
  return envInt("JOIN_RATE_WINDOW_SECONDS", 3600) * 1000;
}

function ipMax() {
  return envInt("JOIN_RATE_IP_MAX", 8);
}

function emailMax() {
  return envInt("JOIN_RATE_EMAIL_MAX", 3);
}

const CHECK_INBOX = {
  ok: true,
  code: "check_inbox",
  message: "Check your inbox to confirm you are on the desk."
};

function htmlStatusUrl(page, status) {
  return siteUrl() + "/" + page + "?status=" + encodeURIComponent(status);
}

async function limited(store, secret, ip, emailNorm) {
  const since = new Date(Date.now() - rateWindowMs()).toISOString();
  const ipHash = hashRateKey("ip", ip, secret);
  const emailHash = hashRateKey("email", emailNorm, secret);
  if (await store.countRateEvents("ip", ipHash, since) >= ipMax()) return true;
  if (await store.countRateEvents("email", emailHash, since) >= emailMax()) return true;
  await store.addRateEvent("ip", ipHash);
  if (await store.countRateEvents("ip", ipHash, since) > ipMax()) return true;
  await store.addRateEvent("email", emailHash);
  return (await store.countRateEvents("email", emailHash, since)) > emailMax();
}

async function issueConfirm(store, mailer, row, email, emailNorm) {
  const secret = tokenSecret();
  const confirmToken = newToken();
  const unsubToken = unsubTokenForEmail(emailNorm, secret);
  const updated = await store.updateSignup(row.id, {
    confirm_token_hash: hashToken(confirmToken, secret),
    confirm_expires_at: new Date(Date.now() + confirmTtlMs()).toISOString(),
    unsub_token_hash: hashToken(unsubToken, secret),
    last_email_at: new Date().toISOString()
  });
  await mailer.send(buildConfirmEmail(email, confirmToken, unsubToken));
  return updated;
}

export function createHandlers(deps) {
  const store = deps.store;
  const mailer = deps.mailer;

  async function handleJoin(request) {
    if (request.method === "OPTIONS") return preflight(request);
    if (request.method !== "POST") return json(request, 405, { ok: false, code: "method", message: "Use POST." });

    let body;
    try {
      body = await readJsonOrForm(request);
    } catch {
      return json(request, 400, { ok: false, code: "invalid", message: "Enter a valid work email." });
    }

    if (honeypotFilled(body.company_website || body.website || body.hp)) {
      return json(request, 200, CHECK_INBOX);
    }

    const parsed = validateEmail(body.email);
    if (!parsed.ok) {
      return json(request, 400, { ok: false, code: "invalid_email", message: "Enter a valid work email." });
    }

    const secret = tokenSecret();
    const ip = clientIp(request);
    if (await limited(store, secret, ip, parsed.emailNorm)) {
      return json(request, 429, { ok: false, code: "rate_limited", message: "Please wait a little before trying again." });
    }

    let existing = await store.findByEmailNorm(parsed.emailNorm);
    if (!existing) {
      const confirmToken = newToken();
      const unsubToken = unsubTokenForEmail(parsed.emailNorm, secret);
      try {
        await store.insertSignup({
          email: parsed.email,
          email_norm: parsed.emailNorm,
          status: "pending",
          confirm_token_hash: hashToken(confirmToken, secret),
          confirm_expires_at: new Date(Date.now() + confirmTtlMs()).toISOString(),
          unsub_token_hash: hashToken(unsubToken, secret),
          last_email_at: new Date().toISOString()
        });
        await mailer.send(buildConfirmEmail(parsed.email, confirmToken, unsubToken));
        if (wantsHtml(request)) return redirect(request, htmlStatusUrl("index.html", "check_inbox") + "#join");
        return json(request, 200, CHECK_INBOX);
      } catch (err) {
        if (!isUniqueConflict(err)) throw err;
        existing = await store.findByEmailNorm(parsed.emailNorm);
        if (!existing) throw err;
      }
    }

    if (existing.status === "confirmed") {
      const unsubToken = unsubTokenForEmail(parsed.emailNorm, secret);
      await store.updateSignup(existing.id, {
        unsub_token_hash: hashToken(unsubToken, secret),
        last_email_at: new Date().toISOString()
      });
      await mailer.send(buildAlreadyEmail(parsed.email, unsubToken));
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("index.html", "check_inbox") + "#join");
      return json(request, 200, CHECK_INBOX);
    }

    if (existing.status === "unsubscribed" || existing.status === "pending") {
      if (existing.status === "unsubscribed") {
        await store.updateSignup(existing.id, {
          status: "pending",
          unsubscribed_at: null
        });
      }
      await issueConfirm(store, mailer, existing, parsed.email, parsed.emailNorm);
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("index.html", "check_inbox") + "#join");
      return json(request, 200, CHECK_INBOX);
    }

    return json(request, 200, CHECK_INBOX);
  }

  async function handleConfirm(request) {
    if (request.method === "OPTIONS") return preflight(request);
    if (request.method !== "POST") {
      return json(request, 405, { ok: false, code: "method", message: "Use POST." });
    }
    const body = await readJsonOrForm(request);
    const token = body.token || "";
    if (!token) {
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "error"));
      return json(request, 400, { ok: false, code: "missing_token", message: "This confirmation link is not valid." });
    }
    const hash = hashToken(token, tokenSecret());
    const row = await store.findByConfirmHash(hash);
    if (!row) {
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "expired"));
      return json(request, 400, { ok: false, code: "expired", message: "This confirmation link is not valid or has expired." });
    }
    if (row.status === "unsubscribed") {
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "expired"));
      return json(request, 400, { ok: false, code: "expired", message: "This confirmation link is not valid or has expired." });
    }
    if (row.status === "confirmed") {
      const payload = { ok: true, code: "already", message: "You are already on the desk." };
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "already"));
      return json(request, 200, payload);
    }
    const expires = row.confirm_expires_at ? Date.parse(row.confirm_expires_at) : 0;
    if (!expires || expires < Date.now()) {
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "expired"));
      return json(request, 400, { ok: false, code: "expired", message: "This confirmation link is not valid or has expired." });
    }
    const updated = await store.updateSignupIf(row.id, {
      status: "pending",
      confirm_token_hash: hash
    }, {
      status: "confirmed",
      confirmed_at: new Date().toISOString()
    });
    if (!updated) {
      const again = await store.findByConfirmHash(hash);
      if (again && again.status === "confirmed") {
        if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "already"));
        return json(request, 200, { ok: true, code: "already", message: "You are already on the desk." });
      }
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "expired"));
      return json(request, 400, { ok: false, code: "expired", message: "This confirmation link is not valid or has expired." });
    }
    if (wantsHtml(request)) return redirect(request, htmlStatusUrl("confirm.html", "confirmed"));
    return json(request, 200, { ok: true, code: "confirmed", message: "You are on the desk." });
  }

  async function handleUnsubscribe(request) {
    if (request.method === "OPTIONS") return preflight(request);
    if (request.method !== "GET" && request.method !== "POST") {
      return json(request, 405, { ok: false, code: "method", message: "Use GET or POST." });
    }
    const url = new URL(request.url);
    let token = url.searchParams.get("token") || "";
    if (!token && request.method === "POST") {
      const body = await readJsonOrForm(request);
      token = body.token || "";
    }
    if (!token) {
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("unsubscribed.html", "error"));
      return json(request, 400, { ok: false, code: "missing_token", message: "This unsubscribe link is not valid." });
    }
    const row = await store.findByUnsubHash(hashToken(token, tokenSecret()));
    if (!row) {
      if (wantsHtml(request)) return redirect(request, htmlStatusUrl("unsubscribed.html", "error"));
      return json(request, 400, { ok: false, code: "expired", message: "This unsubscribe link is not valid." });
    }
    if (row.status !== "unsubscribed") {
      await store.updateSignup(row.id, {
        status: "unsubscribed",
        unsubscribed_at: new Date().toISOString(),
        confirm_token_hash: null,
        confirm_expires_at: null
      });
    }
    if (wantsHtml(request)) return redirect(request, htmlStatusUrl("unsubscribed.html", "unsubscribed"));
    return json(request, 200, { ok: true, code: "unsubscribed", message: "You have been taken off the desk list." });
  }

  async function handleAdminExport(request) {
    if (request.method === "OPTIONS") return preflight(request);
    if (request.method !== "GET") return json(request, 405, { ok: false, code: "method", message: "Use GET." });
    const expected = adminToken();
    if (!expected) return json(request, 503, { ok: false, code: "unavailable", message: "Admin export is not configured." });
    const header = request.headers.get("authorization") || "";
    const got = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
    if (!got || !safeEqual(got, expected)) {
      return json(request, 401, { ok: false, code: "unauthorized", message: "Admin token required." });
    }
    const rows = await store.listSignups();
    const headerLine = "email,status,created_at,confirmed_at,unsubscribed_at";
    const lines = [headerLine].concat(rows.map(function (r) {
      return [r.email, r.status, r.created_at || "", r.confirmed_at || "", r.unsubscribed_at || ""]
        .map(function (v) { return "\"" + String(v).replace(/"/g, "\"\"") + "\""; })
        .join(",");
    }));
    return new Response(lines.join("\n") + "\n", {
      status: 200,
      headers: corsHeaders(request, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"desk-signups.csv\""
      })
    });
  }

  async function handle(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    try {
      if (path === "/api/join") return await handleJoin(request);
      if (path === "/api/confirm") return await handleConfirm(request);
      if (path === "/api/unsubscribe") return await handleUnsubscribe(request);
      if (path === "/api/admin/export") return await handleAdminExport(request);
      return json(request, 404, { ok: false, code: "not_found", message: "Not found." });
    } catch (err) {
      const code = err && err.message ? String(err.message) : "";
      if (code.indexOf("not configured") !== -1 || code.indexOf("JOIN_STORE") !== -1) {
        return json(request, 503, { ok: false, code: "unavailable", message: "Join is not configured on this host." });
      }
      return json(request, 500, { ok: false, code: "error", message: "Something went wrong. Try again." });
    }
  }

  return { handle, handleJoin, handleConfirm, handleUnsubscribe, handleAdminExport };
}
