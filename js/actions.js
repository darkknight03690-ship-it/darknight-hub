/* Wire live actions onto the existing Night Desk markup. */
import { siteRoot, signToolkitFiles } from "./backend.js";

function note(msg) {
  var n = document.getElementById("live-note") || document.getElementById("demo-note");
  if (!n) return;
  n.hidden = false;
  n.textContent = msg;
  n.focus();
}

function flash(msg) {
  try { sessionStorage.setItem("nd-note", msg); } catch (e) { /* private mode */ }
}

function showFlash() {
  try {
    var m = sessionStorage.getItem("nd-note");
    if (m) {
      sessionStorage.removeItem("nd-note");
      note(m);
    }
  } catch (e) { /* private mode */ }
}

function shortFileType(mime, name) {
  var t = String(mime || "") + " " + String(name || "");
  if (/pdf/i.test(t)) return "PDF";
  if (/sheet|excel|xls/i.test(t)) return "Excel";
  if (/presentation|powerpoint|ppt/i.test(t)) return "PowerPoint";
  if (/word|doc/i.test(t)) return "Word";
  if (/csv/i.test(t)) return "CSV";
  if (/markdown|md/i.test(t)) return "Markdown";
  if (/zip/i.test(t)) return "Zip";
  if (/plain|txt/i.test(t)) return "Text";
  return mime || "File";
}

function esc(s) {
  if (window.NDApp && window.NDApp.esc) return window.NDApp.esc(s);
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
  });
}

function requireUser(sb, nd) {
  if (nd.me && nd.session) return true;
  note("Sign in with a magic link first — use Join the desk on the home page.");
  return false;
}

function updateNav(nd) {
  document.querySelectorAll(".nav .btn.sm").forEach(function (a) {
    if (nd.live && nd.me) {
      a.textContent = "Your desk";
      a.setAttribute("href", "account.html");
    } else if (nd.live) {
      a.textContent = "Join the desk";
      a.setAttribute("href", "index.html#join");
    }
  });
  if (nd.live && nd.me) {
    var nav = document.getElementById("primary-nav");
    if (nav && !nav.querySelector('[data-nav="submit"]')) {
      var s = document.createElement("a");
      s.href = "submit.html";
      s.setAttribute("data-nav", "submit");
      s.textContent = "Submit";
      nav.appendChild(s);
    }
    if (nav && nd.me.appRole === "admin" && !nav.querySelector('[data-nav="admin"]')) {
      var ad = document.createElement("a");
      ad.href = "admin.html";
      ad.setAttribute("data-nav", "admin");
      ad.textContent = "Admin";
      nav.appendChild(ad);
    }
  }
}

function liveJoinCopy(nd) {
  var form = document.querySelector("#join form") || document.getElementById("join-form");
  if (!form || !nd.live) return;
  form.setAttribute("aria-label", "Join with a magic link");
  var btn = form.querySelector("[data-action='join'], [data-demo]");
  if (btn) {
    btn.removeAttribute("data-demo");
    btn.setAttribute("data-action", "join");
  }
  var hint = form.querySelector(".note");
  if (hint) hint.textContent = "We'll email a magic link. No password. LinkedIn sign-in needs provider set-up in the hosted project (see SETUP.md).";
  if (nd.config && nd.config.linkedInOAuth && !form.querySelector("[data-action='linkedin']")) {
    var li = document.createElement("button");
    li.type = "button";
    li.className = "btn ghost";
    li.setAttribute("data-action", "linkedin");
    li.textContent = "Continue with LinkedIn";
    form.appendChild(li);
  }
}

function liveToolkitButtons() {
  document.querySelectorAll("[data-demo]").forEach(function (el) {
    var label = (el.textContent || "").trim();
    if (/Adapt this toolkit/i.test(label)) { el.removeAttribute("data-demo"); el.setAttribute("data-action", "adapt"); }
    else if (/^Download$/i.test(label)) { el.removeAttribute("data-demo"); el.setAttribute("data-action", "download"); }
    else if (/Light a lantern/i.test(label)) { el.removeAttribute("data-demo"); el.setAttribute("data-action", "lantern"); }
    else if (/Post reply/i.test(label)) { el.removeAttribute("data-demo"); el.setAttribute("data-action", "reply"); }
    else if (/Start a discussion/i.test(label)) { el.removeAttribute("data-demo"); el.setAttribute("data-action", "start-discussion"); }
    else if (/Request an invite/i.test(label)) { el.removeAttribute("data-demo"); el.setAttribute("data-action", "join"); }
  });
  var actions = document.querySelector(".page-hero .actions");
  if (actions && document.body.getAttribute("data-page") === "toolkit" && !actions.querySelector("[data-action='report']")) {
    var r = document.createElement("button");
    r.type = "button";
    r.className = "btn ghost";
    r.setAttribute("data-action", "report");
    r.textContent = "Report";
    actions.appendChild(r);
  }
}

function currentToolkit(nd) {
  var id = new URLSearchParams(location.search).get("id");
  var list = (nd.toolkits || []).concat(nd.mine || []);
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return list[0];
}

function currentDiscussion(nd) {
  var id = new URLSearchParams(location.search).get("id");
  var list = nd.discussions || [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return list[0];
}

async function sendMagicLink(sb, email) {
  var redirect = siteRoot() + "index.html";
  var res = await sb.auth.signInWithOtp({
    email: email,
    options: { emailRedirectTo: redirect, shouldCreateUser: true }
  });
  if (res.error) throw res.error;
}

export function bindLive(sb, nd) {
  nd.config = window.ND_CONFIG;
  updateNav(nd);
  liveJoinCopy(nd);
  liveToolkitButtons();
  if (document.body.getAttribute("data-page") === "toolkit" && window.ND_SUPABASE) {
    var current = (function () {
      var id = new URLSearchParams(location.search).get("id");
      var list = (nd.toolkits || []).concat(nd.mine || []);
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return list[0];
    })();
    if (current) {
      signToolkitFiles(window.ND_SUPABASE, current).then(function (tk) {
        var files = document.getElementById("tk-files");
        if (!files || !tk.files) return;
        files.innerHTML = tk.files.map(function (f) {
          var meta = esc(f.type || "") + " · " + esc(f.size || "");
          var inner = "<span>" + esc(f.name) + '</span><span class="meta">' + meta + "</span>";
          if (f.url) return '<li><a class="link" href="' + esc(f.url) + '" target="_blank" rel="noopener">' + inner + "</a></li>";
          return "<li>" + inner + "</li>";
        }).join("");
      }).catch(function () { /* listing still works without signed URLs */ });
    }
  }
  var channelSel = document.querySelector("#discuss-form [name=channel]");
  if (channelSel && nd.practices) {
    channelSel.innerHTML = nd.practices.map(function (p) {
      return "<option value=\"" + p.replace(/"/g, "&quot;") + "\">" + p + "</option>";
    }).join("");
  }

  var banner = document.querySelector(".banner");
  if (banner && nd.live) {
    banner.innerHTML = nd.site && nd.site.example
      ? "<strong>Live desk with example seed.</strong> Fictional seed listings are tagged Example. Member posts go through review."
      : "<strong>Live desk.</strong> Sign in to submit a toolkit, adapt one, light a lantern or reply.";
  }
  showFlash();

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    e.preventDefault();
    handle(action, btn).catch(function (err) {
      note(err.message || String(err));
    });
  });

  var joinForm = document.querySelector("#join form");
  if (joinForm) {
    joinForm.addEventListener("submit", function (e) {
      e.preventDefault();
      handle("join", joinForm.querySelector("button")).catch(function (err) { note(err.message || String(err)); });
    });
  }

  var profileForm = document.getElementById("profile-form");
  if (profileForm) {
    profileForm.addEventListener("submit", function (e) {
      e.preventDefault();
      handle("save-profile", profileForm).catch(function (err) { note(err.message || String(err)); });
    });
  }

  var submitForm = document.getElementById("submit-form");
  if (submitForm) {
    submitForm.addEventListener("submit", function (e) {
      e.preventDefault();
      handle("submit-toolkit", submitForm).catch(function (err) { note(err.message || String(err)); });
    });
  }

  var discussForm = document.getElementById("discuss-form");
  if (discussForm) {
    discussForm.addEventListener("submit", function (e) {
      e.preventDefault();
      handle("start-discussion", discussForm).catch(function (err) { note(err.message || String(err)); });
    });
  }

  async function handle(action, el) {
    if (action === "join") {
      var emailInput = document.getElementById("join-email") || document.querySelector("input[type=email]");
      var email = emailInput && emailInput.value.trim();
      if (!email) throw new Error("Enter a work email.");
      await sendMagicLink(sb, email);
      note("Check your inbox for a magic link. Locally it appears in Mailpit at http://127.0.0.1:54324");
      return;
    }
    if (action === "linkedin") {
      var res = await sb.auth.signInWithOAuth({
        provider: "linkedin_oidc",
        options: { redirectTo: siteRoot() + "index.html" }
      });
      if (res.error) throw res.error;
      return;
    }
    if (action === "signout") {
      await sb.auth.signOut();
      location.href = "index.html";
      return;
    }
    if (action === "save-profile") {
      if (!requireUser(sb, nd)) return;
      var fd = new FormData(el);
      var upd = await sb.from("profiles").update({
        name: String(fd.get("name") || "").trim(),
        role_title: String(fd.get("role_title") || "").trim() || "Member",
        base: String(fd.get("base") || "").trim(),
        bio: String(fd.get("bio") || "").trim(),
        initials: String(fd.get("name") || "M").replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "M"
      }).eq("id", nd.me.uuid);
      if (upd.error) throw upd.error;
      note("Profile saved.");
      return;
    }
    if (action === "adapt") {
      if (!requireUser(sb, nd)) return;
      var tk = currentToolkit(nd);
      var adapted = await sb.rpc("adapt_toolkit", { source_slug: tk.id });
      if (adapted.error) throw adapted.error;
      var copy = adapted.data;
      flash("Adapted. This is your personal copy, linked to the parent toolkit.");
      location.href = "toolkit.html?id=" + encodeURIComponent(copy.slug);
      return;
    }
    if (action === "lantern") {
      if (!requireUser(sb, nd)) return;
      var page = document.body.getAttribute("data-page");
      var targetType = page === "discussion" ? "discussion" : "toolkit";
      var target = targetType === "discussion" ? currentDiscussion(nd) : currentToolkit(nd);
      var lit = await sb.rpc("light_lantern", { p_target_type: targetType, p_target_id: target.uuid });
      if (lit.error) throw lit.error;
      var count = document.getElementById("tk-lantern-count");
      if (count) count.textContent = String((parseInt(count.textContent, 10) || 0) + 1);
      note("Lantern lit.");
      return;
    }
    if (action === "download") {
      var toolkit = currentToolkit(nd);
      var withFile = (toolkit.files || []).filter(function (f) { return f.url; })[0];
      if (withFile) {
        window.open(withFile.url, "_blank", "noopener");
        return;
      }
      note("This listing has no uploaded file yet (seed example files are metadata only).");
      return;
    }
    if (action === "reply") {
      if (!requireUser(sb, nd)) return;
      var box = document.getElementById("reply") || document.getElementById("d-reply");
      var text = box && box.value.trim();
      if (!text) throw new Error("Write a reply first.");
      var pageName = document.body.getAttribute("data-page");
      var payload = { author_id: nd.me.uuid, body: text };
      if (pageName === "discussion") payload.discussion_id = currentDiscussion(nd).uuid;
      else payload.toolkit_id = currentToolkit(nd).uuid;
      var posted = await sb.from("replies").insert(payload);
      if (posted.error) throw posted.error;
      note("Reply posted.");
      location.reload();
      return;
    }
    if (action === "report") {
      if (!requireUser(sb, nd)) return;
      var reason = window.prompt("Why are you reporting this? (No client-confidential material.)");
      if (!reason || !reason.trim()) return;
      var item = document.body.getAttribute("data-page") === "discussion" ? currentDiscussion(nd) : currentToolkit(nd);
      var type = document.body.getAttribute("data-page") === "discussion" ? "discussion" : "toolkit";
      var rep = await sb.from("reports").insert({
        reporter_id: nd.me.uuid,
        target_type: type,
        target_id: item.uuid,
        reason: reason.trim()
      });
      if (rep.error) throw rep.error;
      note("Report sent to maintainers.");
      return;
    }
    if (action === "start-discussion") {
      if (!requireUser(sb, nd)) return;
      var form = document.getElementById("discuss-form");
      var panel = document.getElementById("discuss-panel");
      if (panel) panel.hidden = false;
      if (!form) {
        note("Use the form on this page to start a discussion.");
        return;
      }
      var dfd = new FormData(form);
      var title = String(dfd.get("title") || "").trim();
      var channel = String(dfd.get("channel") || "").trim();
      var opener = String(dfd.get("body") || "").trim();
      if (!title || !channel) {
        note("Add a title and channel, then submit.");
        var titleEl = form.querySelector("[name=title]");
        if (titleEl) titleEl.focus();
        return;
      }
      var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) + "-" + nd.me.uuid.slice(0, 8);
      var ins = await sb.from("discussions").insert({
        slug: slug,
        title: title,
        channel: channel,
        author_id: nd.me.uuid
      }).select("id, slug").single();
      if (ins.error) throw ins.error;
      if (opener) {
        var r = await sb.from("replies").insert({ discussion_id: ins.data.id, author_id: nd.me.uuid, body: opener });
        if (r.error) throw r.error;
      }
      location.href = "discussion.html?id=" + encodeURIComponent(ins.data.slug);
      return;
    }
    if (action === "submit-toolkit") {
      if (!requireUser(sb, nd)) return;
      var sform = el;
      if (!sform.governance || !sform.governance.checked) {
        throw new Error("You must acknowledge the governance rules before upload.");
      }
      var sfd = new FormData(sform);
      var title = String(sfd.get("title") || "").trim();
      if (!title) throw new Error("Add a title.");
      var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) + "-" + nd.me.uuid.slice(0, 8);
      var overview = String(sfd.get("overview") || "").split(/\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
      var insTk = await sb.from("toolkits").insert({
        slug: slug,
        title: title,
        practice: String(sfd.get("practice")),
        format: String(sfd.get("format")),
        sector: String(sfd.get("sector")),
        summary: String(sfd.get("summary") || "").trim(),
        overview: overview,
        version: "1.0",
        licence: String(sfd.get("licence") || "CC BY 4.0"),
        author_id: nd.me.uuid,
        status: "pending",
        governance_ack: true
      }).select("id, slug").single();
      if (insTk.error) throw insTk.error;
      var ver = await sb.from("toolkit_versions").insert({
        toolkit_id: insTk.data.id,
        version: "1.0",
        note: String(sfd.get("version_note") || "First version."),
        created_by: nd.me.uuid
      }).select("id").single();
      if (ver.error) throw ver.error;
      await sb.from("toolkit_contributors").insert({ toolkit_id: insTk.data.id, profile_id: nd.me.uuid });
      var fileInput = sform.querySelector('input[type="file"]');
      var files = fileInput && fileInput.files ? Array.prototype.slice.call(fileInput.files) : [];
      for (var fi = 0; fi < files.length; fi++) {
        var file = files[fi];
        var path = nd.me.uuid + "/" + insTk.data.id + "/" + file.name.replace(/[^A-Za-z0-9._-]/g, "_");
        var up = await sb.storage.from("toolkit-files").upload(path, file, { upsert: false });
        if (up.error) throw up.error;
        var sizeLabel = file.size > 1048576 ? (file.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(file.size / 1024)) + " KB";
        var meta = await sb.from("toolkit_files").insert({
          toolkit_id: insTk.data.id,
          version_id: ver.data.id,
          name: file.name,
          file_type: shortFileType(file.type, file.name),
          size_label: sizeLabel,
          storage_path: path
        });
        if (meta.error) throw meta.error;
      }
      flash("Submitted for review. An admin will approve it before it appears in the library.");
      location.href = "account.html";
      return;
    }
    if (action === "approve" || action === "reject") {
      if (!requireUser(sb, nd)) return;
      var id = el.getAttribute("data-id");
      var ap = await sb.rpc("approve_toolkit", { p_id: id, p_status: action === "approve" ? "approved" : "rejected" });
      if (ap.error) throw ap.error;
      note(action === "approve" ? "Approved." : "Rejected.");
      location.reload();
    }
  }
}
