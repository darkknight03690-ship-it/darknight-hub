/* Night Desk — Join the desk. Vanilla JS, no build step. */
(function () {
  "use strict";

  function config() {
    return window.ND_JOIN || {};
  }

  function apiBase() {
    var configured = (config().apiBase || "").replace(/\/$/, "");
    if (configured) return configured;
    var host = location.hostname;
    if (host === "127.0.0.1" || host === "localhost") return location.protocol + "//" + host + ":3001";
    return "";
  }

  function githubIssue() {
    return config().githubNewIssue || "";
  }

  function joinFormEnabled() {
    var c = config();
    return c.joinForm !== false && c.joinEnabled !== false;
  }

  function validEmail(value) {
    var v = String(value || "").trim();
    if (!v || v.length > 254) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  function setStatus(box, form, kind, text, retry) {
    if (!box) return;
    box.hidden = false;
    box.className = "join-status" + (kind ? " is-" + kind : "");
    box.textContent = "";
    var p = document.createElement("p");
    p.textContent = text;
    box.appendChild(p);
    if (retry && form) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn ghost";
      b.textContent = "Try again";
      b.addEventListener("click", function () {
        box.hidden = true;
        box.textContent = "";
        form.hidden = false;
        var privacy = form.parentElement && form.parentElement.querySelector(".join-privacy");
        if (privacy) privacy.hidden = false;
        var email = form.querySelector('input[type="email"]');
        if (email) email.focus();
      });
      box.appendChild(b);
    }
    var issue = githubIssue();
    if (kind === "err" && issue) {
      var a = document.createElement("a");
      a.className = "link";
      a.href = issue;
      a.rel = "noopener";
      a.textContent = "Or open a GitHub issue";
      var wrap = document.createElement("p");
      wrap.appendChild(a);
      box.appendChild(wrap);
    }
  }

  function applyQueryState(form, box) {
    var status = new URLSearchParams(location.search).get("status");
    if (!status || !form) return;
    if (status === "check_inbox") {
      form.hidden = true;
      var privacy = form.parentElement && form.parentElement.querySelector(".join-privacy");
      if (privacy) privacy.hidden = true;
      setStatus(box, form, "ok", "Check your inbox to confirm you are on the desk.", false);
    } else if (status === "error") {
      setStatus(box, form, "err", "Something went wrong. Try again.", true);
    }
  }

  function bindForm(form) {
    var box = document.getElementById("join-status");
    var email = form.querySelector('input[type="email"]');
    var hp = form.querySelector("input.hp, input[name='company_website']");
    var btn = form.querySelector('button[type="submit"], button.btn');
    var privacy = form.parentElement && form.parentElement.querySelector(".join-privacy");
    var base = apiBase();
    if (base) form.setAttribute("action", base + "/api/join");
    else form.removeAttribute("action");
    form.setAttribute("method", "post");
    form.setAttribute("novalidate", "");
    form.removeAttribute("onsubmit");
    applyQueryState(form, box);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!email) return;
      var value = email.value;
      email.setCustomValidity("");
      if (!validEmail(value)) {
        email.setCustomValidity("Enter a valid work email.");
        email.reportValidity();
        setStatus(box, form, "err", "Enter a valid work email.", false);
        return;
      }
      if (hp && hp.value) {
        form.hidden = true;
        if (privacy) privacy.hidden = true;
        setStatus(box, form, "ok", "Check your inbox to confirm you are on the desk.", false);
        return;
      }
      if (!base || !joinFormEnabled()) {
        var issue = githubIssue();
        if (issue) {
          location.href = issue;
          return;
        }
        setStatus(box, form, "err", "Join is not configured on this host.", true);
        return;
      }
      if (btn) btn.disabled = true;
      form.classList.add("is-busy");
      fetch(base + "/api/join", {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, company_website: hp ? hp.value : "" })
      }).then(function (res) {
        return res.json().then(function (data) {
          return { res: res, data: data };
        }).catch(function () {
          return { res: res, data: null };
        });
      }).then(function (out) {
        var data = out.data || {};
        if (out.res.ok && data.ok) {
          form.hidden = true;
          if (privacy) privacy.hidden = true;
          setStatus(box, form, "ok", data.message || "Check your inbox to confirm you are on the desk.", false);
          return;
        }
        if (out.res.status === 429) {
          setStatus(box, form, "err", data.message || "Please wait a little before trying again.", true);
          return;
        }
        if (out.res.status === 400) {
          setStatus(box, form, "err", data.message || "Enter a valid work email.", false);
          return;
        }
        setStatus(box, form, "err", data.message || "Something went wrong. Try again.", true);
      }).catch(function () {
        setStatus(box, form, "err", "Something went wrong. Try again.", true);
      }).then(function () {
        if (btn) btn.disabled = false;
        form.classList.remove("is-busy");
      });
    });
  }

  function bindConfirmPage() {
    var box = document.getElementById("confirm-status");
    if (!box) return;
    var params = new URLSearchParams(location.search);
    var token = params.get("token") || "";
    var status = params.get("status") || "";
    var messages = {
      confirmed: "You are on the desk.",
      already: "You are already on the desk.",
      expired: "This confirmation link is not valid or has expired.",
      error: "Something went wrong. Try again.",
      unsubscribed: "You have been taken off the desk list."
    };
    if (status && messages[status]) {
      box.hidden = false;
      box.className = "join-status " + (status === "confirmed" || status === "already" || status === "unsubscribed" ? "is-ok" : "is-err");
      box.textContent = messages[status];
      return;
    }
    if (!token) {
      box.hidden = false;
      box.className = "join-status is-err";
      box.textContent = messages.expired;
      return;
    }
    var base = apiBase();
    var path = box.getAttribute("data-endpoint") || "/api/confirm";
    var isUnsub = path.indexOf("unsubscribe") !== -1;
    if (!base) {
      box.hidden = false;
      box.className = "join-status is-err";
      box.textContent = "Join is not configured on this host.";
      return;
    }
    function applyResult(out) {
      var data = out.data || {};
      var code = data.code || (out.res.ok ? (isUnsub ? "unsubscribed" : "confirmed") : "error");
      box.className = "join-status " + (out.res.ok ? "is-ok" : "is-err");
      box.textContent = data.message || messages[code] || messages.error;
      return !!(out.res && out.res.ok);
    }
    function postToken() {
      return fetch(base + path, {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ token: token })
      }).then(function (res) {
        return res.json().then(function (data) { return { res: res, data: data }; }).catch(function () {
          return { res: res, data: {} };
        });
      }).then(applyResult).catch(function () {
        box.className = "join-status is-err";
        box.textContent = messages.error;
        return false;
      });
    }
    if (isUnsub) {
      box.hidden = false;
      box.textContent = "Working…";
      postToken();
      return;
    }
    box.hidden = false;
    box.className = "join-status";
    box.textContent = "";
    var prompt = document.createElement("p");
    prompt.textContent = "Confirm this is your email to join the desk.";
    box.appendChild(prompt);
    var btn = document.getElementById("confirm-btn") || document.createElement("button");
    btn.id = "confirm-btn";
    btn.type = "button";
    btn.className = "btn";
    btn.hidden = false;
    btn.textContent = "Confirm I am on the desk";
    if (!btn.parentNode) box.appendChild(btn);
    btn.addEventListener("click", function () {
      btn.disabled = true;
      box.textContent = "Confirming…";
      postToken().then(function (ok) {
        if (!ok) btn.disabled = false;
      });
    });
  }

  function bindAdmin() {
    var form = document.getElementById("join-admin-form");
    if (!form) return;
    var token = form.querySelector("#admin-token");
    var box = document.getElementById("join-admin-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var base = apiBase();
      if (!base) {
        setStatus(box, form, "err", "Join is not configured on this host.", false);
        return;
      }
      fetch(base + "/api/admin/export", {
        headers: { Authorization: "Bearer " + (token ? token.value : "") }
      }).then(function (res) {
        if (!res.ok) {
          return res.json().then(function (data) {
            setStatus(box, form, "err", (data && data.message) || "Admin token required.", false);
          });
        }
        return res.blob().then(function (blob) {
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "desk-signups.csv";
          a.click();
          setStatus(box, form, "ok", "Export downloaded.", false);
        });
      }).catch(function () {
        setStatus(box, form, "err", "Something went wrong. Try again.", false);
      });
    });
  }

  document.querySelectorAll("form.join-form, form[data-join]").forEach(bindForm);
  bindConfirmPage();
  bindAdmin();
})();
