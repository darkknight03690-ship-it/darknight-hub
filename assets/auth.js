/* Dark Night · Night Desk — member auth (Supabase Auth, public publishable key only).
   Never place a secret or service key in this file. */
(function () {
  "use strict";

  var SUPABASE_URL = "https://tbgnnbjjzonftgdgoptk.supabase.co";
  var SUPABASE_PUBLISHABLE_KEY = "sb_publishable_oFXGh7SFA9t5jFwQ-3KLqw_vTg_5UGA";
  var CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js";
  var LOCAL_LIB = "assets/supabase-js-2.umd.js";

  var page = document.body.getAttribute("data-auth-page") || "";
  var clientPromise = null;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { window.supabase && window.supabase.createClient ? resolve() : reject(new Error("library missing")); };
      s.onerror = function () { reject(new Error("load failed: " + src)); };
      document.head.appendChild(s);
    });
  }

  function loadLibrary() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return loadScript(LOCAL_LIB).catch(function () { return loadScript(CDN); });
  }

  function getClient() {
    if (!clientPromise) {
      clientPromise = loadLibrary().then(function () {
        return window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "dn-auth" }
        });
      });
    }
    return clientPromise;
  }

  function safeNext(raw) {
    if (!raw) return "app.html";
    try {
      var u = new URL(raw, window.location.href);
      if (u.origin !== window.location.origin) return "app.html";
      var p = u.pathname.replace(/^\/+/, "");
      if (!/^[A-Za-z0-9_\-\/.]*$/.test(p) || p.indexOf("..") !== -1) return "app.html";
      if (!p || /auth\.html$/.test(p)) return "app.html";
      return p + u.search;
    } catch (e) { return "app.html"; }
  }

  function friendly(err) {
    var m = (err && (err.message || err.error_description)) || "Something went wrong. Please try again.";
    if (/invalid login credentials/i.test(m)) return "That email and password do not match. Please try again.";
    if (/email not confirmed/i.test(m)) return "Please verify your email first. Check your inbox for the confirmation link.";
    if (/already registered|already exists/i.test(m)) return "An account with this email already exists. Try signing in instead.";
    if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a minute and try again.";
    if (/failed to fetch|network/i.test(m)) return "Could not reach the sign-in service. Check your connection and try again.";
    if (/password/i.test(m) && /least|short|weak/i.test(m)) return "Please choose a stronger password of at least 8 characters.";
    return m;
  }

  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  /* ---------- nav state across the site ---------- */
  function paintNav(session) {
    var signedIn = !!(session && session.user);
    document.querySelectorAll("[data-auth-when]").forEach(function (el) {
      var want = el.getAttribute("data-auth-when");
      el.hidden = want === "in" ? !signedIn : signedIn;
    });
    document.documentElement.setAttribute("data-auth-state", signedIn ? "in" : "out");
  }

  function bindSignOut(client) {
    document.querySelectorAll("[data-auth-signout]").forEach(function (btn) {
      if (btn.__dnBound) return;
      btn.__dnBound = true;
      btn.addEventListener("click", async function () {
        btn.disabled = true;
        try { await client.auth.signOut(); } catch (e) {}
        window.location.href = page === "app" ? "auth.html" : "index.html";
      });
    });
  }

  /* ---------- auth page ---------- */
  function initAuthPage(client) {
    var params = new URLSearchParams(window.location.search);
    var next = safeNext(params.get("next"));
    var card = document.getElementById("auth-card");
    var tabs = document.getElementById("auth-tabs");
    var tabIn = document.getElementById("tab-signin");
    var tabUp = document.getElementById("tab-signup");
    var formIn = document.getElementById("form-signin");
    var formUp = document.getElementById("form-signup");
    var formForgot = document.getElementById("form-forgot");
    var formNew = document.getElementById("form-newpass");
    var done = document.getElementById("auth-done");
    var banner = document.getElementById("auth-banner");
    var recovery = false;

    function showBanner(kind, text) {
      banner.className = "auth-banner " + kind;
      banner.textContent = text;
      banner.hidden = !text;
    }
    function clearErrors(form) {
      form.querySelectorAll(".field-error").forEach(function (e) { e.textContent = ""; });
      form.querySelectorAll("[aria-invalid]").forEach(function (e) { e.removeAttribute("aria-invalid"); });
    }
    function fieldError(input, msg) {
      var e = document.getElementById(input.id + "-error");
      if (e) e.textContent = msg;
      input.setAttribute("aria-invalid", "true");
    }
    function view(name) {
      [formIn, formUp, formForgot, formNew, done].forEach(function (f) { f.hidden = true; });
      tabs.hidden = !(name === "signin" || name === "signup");
      tabIn.setAttribute("aria-selected", name === "signin" ? "true" : "false");
      tabUp.setAttribute("aria-selected", name === "signup" ? "true" : "false");
      ({ signin: formIn, signup: formUp, forgot: formForgot, newpass: formNew, done: done })[name].hidden = false;
      var titles = { signin: "Welcome back", signup: "Create your account", forgot: "Reset your password", newpass: "Choose a new password", done: "Check your inbox" };
      document.getElementById("auth-title").textContent = titles[name];
      var subs = {
        signin: "Sign in to your Dark Night workspace.",
        signup: "Join Night Desk with your email. We will send a verification link.",
        forgot: "Enter your email and we will send you a reset link.",
        newpass: "Set a new password for your account.",
        done: ""
      };
      document.getElementById("auth-sub").textContent = subs[name];
      document.getElementById("auth-sub").hidden = !subs[name];
    }
    function showDone(title, text) {
      view("done");
      document.getElementById("done-title").textContent = title;
      document.getElementById("done-text").textContent = text;
    }
    function busy(form, on) {
      var b = form.querySelector("button[type=submit]");
      if (b) { b.disabled = on; b.dataset.label = b.dataset.label || b.textContent; b.textContent = on ? "Please wait…" : b.dataset.label; }
    }

    tabIn.addEventListener("click", function () { showBanner("", ""); view("signin"); history.replaceState(null, "", location.pathname + location.search); });
    tabUp.addEventListener("click", function () { showBanner("", ""); view("signup"); history.replaceState(null, "", location.pathname + location.search + "#signup"); });
    document.getElementById("link-forgot").addEventListener("click", function (e) { e.preventDefault(); showBanner("", ""); view("forgot"); var em = formIn.email.value; if (em) formForgot.email.value = em; formForgot.email.focus(); });
    document.getElementById("link-back").addEventListener("click", function (e) { e.preventDefault(); showBanner("", ""); view("signin"); });
    document.getElementById("done-back").addEventListener("click", function (e) { e.preventDefault(); showBanner("", ""); view("signin"); });

    formIn.addEventListener("submit", async function (e) {
      e.preventDefault(); clearErrors(formIn); showBanner("", "");
      var email = formIn.email.value.trim(), pw = formIn.password.value, ok = true;
      if (!validEmail(email)) { fieldError(formIn.email, "Enter a valid email address."); ok = false; }
      if (!pw) { fieldError(formIn.password, "Enter your password."); ok = false; }
      if (!ok) return;
      busy(formIn, true);
      try {
        var r = await client.auth.signInWithPassword({ email: email, password: pw });
        if (r.error) { showBanner("error", friendly(r.error)); return; }
        window.location.href = next;
      } catch (err) { showBanner("error", friendly(err)); }
      finally { busy(formIn, false); }
    });

    formUp.addEventListener("submit", async function (e) {
      e.preventDefault(); clearErrors(formUp); showBanner("", "");
      var name = formUp.full_name.value.trim(), email = formUp.email.value.trim(), pw = formUp.password.value, ok = true;
      if (!name) { fieldError(formUp.full_name, "Enter your full name."); ok = false; }
      if (!validEmail(email)) { fieldError(formUp.email, "Enter a valid email address."); ok = false; }
      if (pw.length < 8) { fieldError(formUp.password, "Password must be at least 8 characters."); ok = false; }
      if (!ok) return;
      busy(formUp, true);
      try {
        var r = await client.auth.signUp({
          email: email, password: pw,
          options: { data: { full_name: name }, emailRedirectTo: window.location.origin + "/app.html" }
        });
        if (r.error) { showBanner("error", friendly(r.error)); return; }
        if (r.data && r.data.session) { window.location.href = next; return; }
        showDone("Check your inbox to verify your email", "We sent a verification link to " + email + ". Open it to activate your account, then sign in.");
      } catch (err) { showBanner("error", friendly(err)); }
      finally { busy(formUp, false); }
    });

    formForgot.addEventListener("submit", async function (e) {
      e.preventDefault(); clearErrors(formForgot); showBanner("", "");
      var email = formForgot.email.value.trim();
      if (!validEmail(email)) { fieldError(formForgot.email, "Enter a valid email address."); return; }
      busy(formForgot, true);
      try {
        var r = await client.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/auth.html?reset=1" });
        if (r.error) { showBanner("error", friendly(r.error)); return; }
        showDone("Check your inbox", "If an account exists for " + email + ", a password reset link is on its way.");
      } catch (err) { showBanner("error", friendly(err)); }
      finally { busy(formForgot, false); }
    });

    formNew.addEventListener("submit", async function (e) {
      e.preventDefault(); clearErrors(formNew); showBanner("", "");
      var pw = formNew.password.value, pw2 = formNew.confirm.value;
      if (pw.length < 8) { fieldError(formNew.password, "Password must be at least 8 characters."); return; }
      if (pw !== pw2) { fieldError(formNew.confirm, "The two passwords do not match."); return; }
      busy(formNew, true);
      try {
        var r = await client.auth.updateUser({ password: pw });
        if (r.error) { showBanner("error", friendly(r.error)); return; }
        recovery = false;
        window.location.href = "app.html";
      } catch (err) { showBanner("error", friendly(err)); }
      finally { busy(formNew, false); }
    });

    if (/type=recovery/.test(window.location.hash) || params.get("reset") === "1") recovery = true;
    client.auth.onAuthStateChange(function (event) {
      if (event === "PASSWORD_RECOVERY") { recovery = true; view("newpass"); }
    });

    view(window.location.hash === "#signup" ? "signup" : "signin");
    window.addEventListener("hashchange", function () { if (window.location.hash === "#signup") view("signup"); });

    var hashErr = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
    if (hashErr.get("error_description")) showBanner("error", hashErr.get("error_description").replace(/\+/g, " "));

    card.hidden = false;
    client.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (recovery) { view("newpass"); return; }
      if (s) window.location.replace(next);
    });
  }

  /* ---------- protected workspace ---------- */
  function initAppPage(client) {
    var gate = "auth.html?next=/app.html";
    function reveal() { document.documentElement.classList.remove("auth-pending"); }
    function fmt(ts) {
      if (!ts) return "—";
      var d = new Date(typeof ts === "number" ? ts * 1000 : ts);
      return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    function render(session) {
      var u = session.user || {};
      var meta = u.user_metadata || {};
      var name = meta.full_name || (u.email ? u.email.split("@")[0] : "Member");
      document.getElementById("ws-name").textContent = name;
      document.getElementById("ws-email").textContent = u.email || "—";
      document.getElementById("ws-hello").textContent = "Welcome, " + name.split(" ")[0];
      var verified = !!(u.email_confirmed_at || u.confirmed_at);
      var v = document.getElementById("ws-verified");
      v.textContent = verified ? "Verified" : "Not verified yet";
      v.className = "pill " + (verified ? "ok" : "warn");
      document.getElementById("ws-expiry").textContent = fmt(session.expires_at);
      document.getElementById("ws-since").textContent = fmt(u.created_at);
      document.getElementById("ws-provider").textContent = ((u.app_metadata && u.app_metadata.provider) || "email").replace(/^./, function (c) { return c.toUpperCase(); });
      reveal();
    }
    client.auth.onAuthStateChange(function (event, session) {
      if (event === "SIGNED_OUT" || (!session && event !== "INITIAL_SESSION")) window.location.replace(gate);
      else if (session && event === "TOKEN_REFRESHED") render(session);
    });
    client.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { window.location.replace(gate); return; }
      render(s);
    }).catch(function () { window.location.replace(gate); });
  }

  /* ---------- boot ---------- */
  if (page === "app") document.documentElement.classList.add("auth-pending");

  getClient().then(function (client) {
    window.DNAuth = { client: client };
    bindSignOut(client);
    client.auth.getSession().then(function (r) { paintNav(r.data && r.data.session); }).catch(function () { paintNav(null); });
    client.auth.onAuthStateChange(function (_e, session) { paintNav(session); });
    if (page === "auth") initAuthPage(client);
    if (page === "app") initAppPage(client);
  }).catch(function () {
    paintNav(null);
    if (page === "app") { window.location.replace("auth.html?next=/app.html"); return; }
    if (page === "auth") {
      var b = document.getElementById("auth-banner");
      if (b) { b.className = "auth-banner error"; b.textContent = "The sign-in service could not be loaded. Please refresh the page."; b.hidden = false; }
      var c = document.getElementById("auth-card"); if (c) c.hidden = false;
    }
  });
})();
