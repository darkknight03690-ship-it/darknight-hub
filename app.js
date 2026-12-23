/* Night Desk — renders pages from data.js (example data only). Vanilla JS, no build step. */
(function () {
  "use strict";
  var started = false;

  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  var $ = function (sel) { return document.querySelector(sel); };
  var byId = function (list, id) { if (!list) return null; for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  var param = function (k) { return new URLSearchParams(location.search).get(k); };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var fmtDate = function (iso) {
    if (!iso) return "";
    var p = String(iso).slice(0, 10).split("-");
    return parseInt(p[2], 10) + " " + MONTHS[parseInt(p[1], 10) - 1] + " " + p[0];
  };
  var fmtStamp = function (s) { return fmtDate(s) + (s && String(s).length > 10 ? ", " + String(s).slice(11, 16) : ""); };
  var unknownPerson = function (id) {
    return { id: id || "unknown", name: "Unknown member", role: "Member", base: "", initials: "?", bio: "", practices: [], lanterns: 0, contributions: 0, joined: "", seed: 1 };
  };
  var person = function (id) {
    var D = window.ND;
    return (D && byId(D.contributors, id)) || unknownPerson(id);
  };

  var ICON = {
    lantern: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 1.5h4M8 1.5v1.5" stroke="#14C370" stroke-width="1.4" stroke-linecap="round"/><rect x="4" y="3.5" width="8" height="9" rx="2.5" fill="none" stroke="#14C370" stroke-width="1.4"/><path d="M8 6.2c1 1.1 1.2 2 0 3.6-1.2-1.6-1-2.5 0-3.6z" fill="#14C370"/><path d="M5.5 14.5h5" stroke="#14C370" stroke-width="1.4" stroke-linecap="round"/></svg>',
    adapt: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="8" height="9" rx="2" fill="none" stroke="#B9B9B9" stroke-width="1.4"/><rect x="6" y="5" width="8" height="9" rx="2" fill="#161616" stroke="#14C370" stroke-width="1.4"/></svg>',
    reply: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" fill="none" stroke="#B9B9B9" stroke-width="1.4" stroke-linejoin="round"/></svg>'
  };
  var stat = function (icon, n, label) {
    return '<span class="stat" title="Sample content">' + ICON[icon] + "<span>" + esc(n) + ' <span class="sr">' + esc(label) + " (sample content)</span></span></span>";
  };

  function toolkitCard(t) {
    if (!t) return "";
    var D = window.ND;
    var a = byId(D.contributors, t.author) || unknownPerson(t.author);
    return '<article class="card">' +
      '<div class="tags"><span class="tag">' + esc(t.practice) + '</span><span class="tag dim">' + esc(t.format) + '</span><span class="tag dim">Example</span></div>' +
      '<h3><a href="toolkit.html?id=' + esc(t.id) + '">' + esc(t.title) + "</a></h3>" +
      "<p>" + esc(t.summary) + "</p>" +
      '<p class="small muted">By <a class="link" href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + "</a>" +
      (t.parent ? ' · Adapted from <a class="link" href="toolkit.html?id=' + esc(t.parent) + '">' + esc(t.parent) + "</a>" : "") +
      "</p>" +
      '<div class="foot-row"><span>Version <span class="ver">' + esc(t.version) + "</span></span><span>Updated " + fmtDate(t.updated) + "</span><span>" + esc(t.licence) + "</span>" +
      stat("lantern", t.lanterns, "lanterns") + stat("adapt", t.adapts, "adaptations") + "</div></article>";
  }
  function insightCard(i) {
    var a = person(i.author);
    return '<article class="card"><div class="tags"><span class="tag">' + esc(i.tag) + '</span><span class="tag dim">' + esc(i.read) + ' read</span><span class="tag dim">Example</span></div>' +
      '<h3><a href="article.html?id=' + esc(i.id) + '">' + esc(i.title) + "</a></h3><p>" + esc(i.excerpt) + "</p>" +
      '<div class="foot-row"><span>' + esc(a.name) + "</span><span>" + fmtDate(i.date) + "</span></div></article>";
  }
  function pubCard(p) {
    var a = person(p.author);
    return '<article class="card"><div class="tags"><span class="tag">' + esc(p.type) + '</span><span class="tag dim">' + esc(p.pages) + ' pages</span><span class="tag dim">Example</span></div>' +
      "<h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p>" +
      '<div class="foot-row"><span>By <a class="link" href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + "</a></span><span>" + esc(p.year) + "</span>" +
      '<span class="link is-inert" aria-disabled="true">Read (example)</span></div></article>';
  }
  function discussionRows(list) {
    var D = window.ND;
    return '<ul class="rows">' + list.map(function (d) {
      var a = byId(D.contributors, d.author) || unknownPerson(d.author);
      return '<li><div><a href="discussion.html?id=' + esc(d.id) + '">' + esc(d.title) + '</a><div class="meta">' + esc(d.channel) + " · started by " + esc(a.name) + " · last reply " + fmtStamp(d.last) + "</div></div>" +
        '<div class="meta">' + stat("reply", d.replies, "replies") + " &nbsp; " + stat("lantern", d.lanterns, "lanterns") + "</div></li>";
    }).join("") + "</ul>";
  }
  function contributorCard(c, rank) {
    return '<article class="card"><div class="tags"><span class="tag dim">Example</span></div><div class="person"><span class="av" aria-hidden="true">' + esc(c.initials) + "</span><div>" +
      '<a href="contributor.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a><div class="small muted">' + esc(c.role) + " (example)</div></div></div>" +
      '<div class="foot-row" style="margin-top:16px"><span>#' + rank + "</span>" + stat("lantern", c.lanterns, "lanterns") + "<span>" + c.contributions + " contributions (example)</span></div></article>";
  }
  var sortByLanterns = function (a, b) { return b.lanterns - a.lanterns; };

  function nightHoursFromActivity(stamps) {
    var cells = "", total = 0;
    var hours = ["20:00", "21:00", "22:00", "23:00", "00:00", "01:00", "02:00", "03:00", "04:00"];
    var hourHits = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var end = new Date();
    end.setUTCHours(0, 0, 0, 0);
    var start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 181);
    var counts = {};
    (stamps || []).forEach(function (iso) {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return;
      var h = d.getUTCHours();
      var night = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      if (h < 5) night.setUTCDate(night.getUTCDate() - 1);
      var key = night.toISOString().slice(0, 10);
      counts[key] = (counts[key] || 0) + 1;
      var idx = h >= 20 ? h - 20 : (h <= 4 ? h + 4 : -1);
      if (idx >= 0) hourHits[idx] += 1;
    });
    for (var i = 0; i < 26 * 7; i++) {
      var day = new Date(start);
      day.setUTCDate(start.getUTCDate() + i);
      var n = counts[day.toISOString().slice(0, 10)] || 0;
      var lvl = n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n === 3 ? 3 : 4;
      if (lvl) total++;
      cells += '<span class="' + (lvl ? "l" + lvl : "") + '"></span>';
    }
    var maxH = 1;
    hourHits.forEach(function (v) { if (v > maxH) maxH = v; });
    var bars = "";
    hours.forEach(function (h, idx) {
      var v = Math.round((hourHits[idx] / maxH) * 100);
      bars += '<div><i style="height:' + (v || 2) + '%" title="' + h + '"></i><b>' + h + "</b></div>";
    });
    return { cells: cells, total: total, bars: bars, live: true };
  }

  function nightHoursFromSeed(c) {
    var s = c.seed || 1, rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    var cells = "", total = 0;
    for (var i = 0; i < 26 * 7; i++) {
      var r = rnd(), lvl = r < 0.42 ? 0 : r < 0.64 ? 1 : r < 0.82 ? 2 : r < 0.94 ? 3 : 4;
      if (lvl) total++;
      cells += '<span class="' + (lvl ? "l" + lvl : "") + '"></span>';
    }
    var hours = ["20:00", "21:00", "22:00", "23:00", "00:00", "01:00", "02:00", "03:00", "04:00"], bars = "";
    hours.forEach(function (h) { var v = 15 + Math.round(rnd() * 85); bars += '<div><i style="height:' + v + '%" title="' + h + '"></i><b>' + h + "</b></div>"; });
    return { cells: cells, total: total, bars: bars, live: false };
  }

  var pages = {
    home: function () {
      var D = window.ND;
      var pick = function (ids) {
        return ids.map(function (id) { return byId(D.toolkits, id); }).filter(Boolean);
      };
      var featured = $("#featured");
      if (featured) featured.innerHTML = pick(["steerco-pack", "pmo-tracker", "board-paper-check"]).map(toolkitCard).join("");
      var ia = $("#ia-grc");
      if (ia) ia.innerHTML = D.toolkits.filter(function (t) {
        return t.practice === "Internal Audit" || t.practice === "GRC";
      }).slice(0, 3).map(toolkitCard).join("");
      var insights = $("#latest-insights");
      if (insights) insights.innerHTML = D.insights.slice(0, 3).map(insightCard).join("");
      var pubs = $("#home-pubs");
      if (pubs) pubs.innerHTML = D.publications.slice(0, 3).map(pubCard).join("");
      var people = $("#top-contributors");
      if (people) people.innerHTML = D.contributors.slice().sort(sortByLanterns).slice(0, 4).map(function (c, i) { return contributorCard(c, i + 1); }).join("");
      var talks = $("#home-discussions");
      if (talks) talks.innerHTML = discussionRows(D.discussions.slice(0, 4));
    },

    toolkits: function () {
      var D = window.ND;
      var state = { q: "", practice: "", format: "", sector: "", sort: "lanterns" };
      ["practice", "format", "sector"].forEach(function (k) {
        var sel = $("#f-" + k), list = D[k === "practice" ? "practices" : k + "s"];
        sel.innerHTML = '<option value="">All</option>' + list.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");
        var fromUrl = param(k); if (fromUrl && list.indexOf(fromUrl) > -1) { state[k] = fromUrl; sel.value = fromUrl; }
        sel.addEventListener("change", function () { state[k] = sel.value; render(); });
      });
      $("#chips").innerHTML = '<button type="button" class="chip" data-p="" aria-pressed="true">All practices</button>' +
        D.practices.map(function (p) { return '<button type="button" class="chip" data-p="' + esc(p) + '" aria-pressed="false">' + esc(p) + "</button>"; }).join("");
      $("#chips").addEventListener("click", function (e) {
        var b = e.target.closest(".chip"); if (!b) return;
        state.practice = b.getAttribute("data-p"); $("#f-practice").value = state.practice; render();
      });
      $("#f-q").addEventListener("input", function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
      $("#f-sort").addEventListener("change", function (e) { state.sort = e.target.value; render(); });
      $("#f-clear").addEventListener("click", function () {
        state = { q: "", practice: "", format: "", sector: "", sort: state.sort };
        ["practice", "format", "sector"].forEach(function (k) { $("#f-" + k).value = ""; }); $("#f-q").value = ""; render();
      });
      function render() {
        var list = D.toolkits.filter(function (t) {
          return (!state.practice || t.practice === state.practice) && (!state.format || t.format === state.format) &&
            (!state.sector || t.sector === state.sector) &&
            (!state.q || (t.title + " " + t.summary).toLowerCase().indexOf(state.q) > -1);
        });
        list.sort(state.sort === "updated" ? function (a, b) { return a.updated < b.updated ? 1 : -1; } : state.sort === "adapts" ? function (a, b) { return b.adapts - a.adapts; } : sortByLanterns);
        document.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-p") === state.practice)); });
        $("#count").textContent = list.length + " of " + D.toolkits.length + " toolkits";
        $("#results").innerHTML = list.length ? list.map(toolkitCard).join("") : "";
        $("#empty").hidden = list.length > 0;
      }
      render();
    },

    toolkit: function () {
      var D = window.ND;
      var wanted = param("id");
      var t = (wanted && (byId(D.mine, wanted) || byId(D.toolkits, wanted))) || byId(D.toolkits, "steerco-pack") || D.toolkits[0];
      if (!t) { $("#tk-title").textContent = "Toolkit not found"; return; }
      var a = byId(D.contributors, t.author) || unknownPerson(t.author);
      document.title = t.title + " · Night Desk";
      $("#tk-tags").innerHTML = '<span class="tag">' + esc(t.practice) + '</span><span class="tag dim">' + esc(t.format) + '</span><span class="tag dim">' + esc(t.sector) + "</span>" +
        (t.status === "personal" ? '<span class="tag dim">Your copy</span>' : (t.status && t.status !== "approved" ? '<span class="tag dim">' + esc(t.status) + "</span>" : "")) +
        (t.parent ? '<span class="tag dim">Adapted</span>' : "");
      $("#tk-title").textContent = t.title;
      $("#tk-summary").textContent = t.summary;
      $("#tk-overview").innerHTML = (t.overview || [t.summary]).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      var files = t.files || [{ name: t.title, type: t.format, size: "Example file" }];
      $("#tk-files").innerHTML = files.map(function (f) {
        var meta = esc(f.type || f.file_type || "") + " · " + esc(f.size || f.size_label || "");
        var label = "<span>" + esc(f.name) + '</span><span class="meta">' + meta + "</span>";
        if (f.url) return '<li><a class="link" href="' + esc(f.url) + '" target="_blank" rel="noopener">' + label + "</a></li>";
        return "<li>" + label + "</li>";
      }).join("");
      var versions = t.versions || [{ v: t.version, date: t.updated, note: "Current version." }];
      $("#tk-versions").innerHTML = versions.map(function (v) { return '<li><strong>Version <span class="ver">' + esc(v.v) + '</span></strong> <span class="muted small">· ' + fmtDate(v.date) + "</span><p>" + esc(v.note) + "</p></li>"; }).join("");
      $("#tk-contributors").innerHTML = t.contributors.map(function (id) { var c = person(id); return '<li><div class="person"><span class="av" aria-hidden="true">' + esc(c.initials) + '</span><div><a href="contributor.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a><div class="meta">' + esc(c.role) + "</div></div></div></li>"; }).join("");
      $("#tk-thread").innerHTML = (t.id === "steerco-pack" ? D.discussionsOnToolkit : []).map(function (m) { var c = person(m.who); return '<li><span class="av" aria-hidden="true">' + esc(c.initials) + '</span><div><a class="link" href="contributor.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a> <span class="when">· ' + fmtStamp(m.when) + "</span><p>" + esc(m.text) + "</p></div></li>"; }).join("") || '<li><p class="muted">No discussion yet on this toolkit (example).</p></li>';
      $("#tk-meta").innerHTML = "<dt>Version</dt><dd>" + esc(t.version) + "</dd><dt>Last updated</dt><dd>" + fmtDate(t.updated) + "</dd><dt>Licence</dt><dd>" + esc(t.licence) + "</dd><dt>Author</dt><dd><a class=\"link\" href=\"contributor.html?id=" + esc(a.id) + "\">" + esc(a.name) + "</a></dd><dt>Lanterns</dt><dd>" + t.lanterns + ' <span class="muted">(sample)</span></dd><dt>Adaptations</dt><dd>' + t.adapts + ' <span class="muted">(sample)</span></dd>';
      $("#tk-licence").textContent = t.licence;
      $("#tk-related").innerHTML = t.related.map(function (id) { return toolkitCard(byId(D.toolkits, id)); }).join("");
      var discuss = $("#tk-discuss-link");
      if (discuss) {
        discuss.href = "https://github.com/darkknight03690-ship-it/darknight-hub/issues/new?title=" +
          encodeURIComponent("Toolkit: " + t.title) +
          "&body=" + encodeURIComponent("Issues are public. Do not include client-confidential material.\n\nToolkit: " + t.title + "\n\nComment:\n");
      }
    },

    insights: function () {
      $("#all-insights").innerHTML = window.ND.insights.map(insightCard).join("");
    },

    article: function () {
      var D = window.ND;
      var i = byId(D.insights, param("id") || "night-before-steerco") || D.insights[0];
      if (!i) return;
      var a = byId(D.contributors, i.author) || unknownPerson(i.author);
      document.title = i.title + " · Night Desk";
      $("#ar-tag").textContent = i.tag;
      $("#ar-title").textContent = i.title;
      $("#ar-meta").innerHTML = 'By <a class="link" href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + "</a> · " + fmtDate(i.date) + " · " + esc(i.read) + " read";
      var body = i.body && i.body.length ? i.body.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") :
        '<p class="lead">' + esc(i.excerpt) + '</p><p class="muted">Only the featured article has full text. <a class="link" href="article.html?id=night-before-steerco">Read the featured article</a>.</p>';
      if (i.checklist && i.checklist.length) body += '<h2 style="font-size:24px;margin-top:32px">Before you close the laptop</h2><ul class="checklist">' + i.checklist.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>";
      $("#ar-body").innerHTML = body;
      $("#ar-more").innerHTML = D.insights.filter(function (x) { return x.id !== i.id; }).slice(0, 3).map(insightCard).join("");
    },

    library: function () {
      $("#pubs").innerHTML = window.ND.publications.map(pubCard).join("");
    },

    contributor: function () {
      var D = window.ND;
      var c = byId(D.contributors, param("id") || "lena-marsh") || byId(D.contributors, "lena-marsh") || D.contributors[0];
      if (!c) return;
      document.title = c.name + " · Night Desk";
      $("#c-av").textContent = c.initials;
      $("#c-name").textContent = c.name;
      $("#c-role").textContent = c.role + (c.base ? " · " + c.base : "");
      $("#c-bio").textContent = c.bio;
      var tks = D.toolkits.filter(function (t) { return t.author === c.id; });
      var helped = D.toolkits.filter(function (t) { return t.author !== c.id && (t.contributors || []).indexOf(c.id) > -1; });
      $("#c-stats").innerHTML = "<div><strong>" + c.lanterns + "</strong>Lanterns received</div><div><strong>" + c.contributions + "</strong>Contributions</div><div><strong>" + tks.length + "</strong>Toolkits authored</div><div><strong>" + fmtDate(c.joined) + "</strong>Joined</div>";
      $("#c-practices").innerHTML = (c.practices || []).map(function (p) { return '<a class="tag" href="toolkits.html?practice=' + encodeURIComponent(p) + '">' + esc(p) + "</a>"; }).join("");
      $("#c-toolkits").innerHTML = tks.map(toolkitCard).join("") || '<p class="muted">No toolkits authored yet' + (D.live ? "." : " (example).") + "</p>";
      $("#c-helped").innerHTML = helped.length ? '<ul class="rows">' + helped.map(function (t) { return '<li><a href="toolkit.html?id=' + esc(t.id) + '">' + esc(t.title) + '</a><span class="meta">Contributed improvements · version ' + esc(t.version) + "</span></li>"; }).join("") + "</ul>" : '<p class="muted">No contributions to other toolkits yet' + (D.live ? "." : " (example).") + "</p>";
      var nh = (c.activity && c.activity.length) ? nightHoursFromActivity(c.activity) : nightHoursFromSeed(c);
      $("#c-nights").innerHTML = nh.cells;
      $("#c-nights").setAttribute("aria-label", (nh.live ? "Night-hours activity" : "Example night-hours activity") + ": active on " + nh.total + " of 182 nights in the last 26 weeks");
      $("#c-nights-sum").textContent = "Active on " + nh.total + " of 182 nights in the last 26 weeks" + (nh.live ? ", from real activity timestamps (UTC)." : " (example values).");
      $("#c-hours").innerHTML = nh.bars;
    },

    community: function () {
      var D = window.ND;
      $("#all-discussions").innerHTML = D.discussions.map(function (d) {
        var a = byId(D.contributors, d.author) || unknownPerson(d.author);
        return '<article class="card" id="' + esc(d.id) + '"><div class="tags"><span class="tag">' + esc(d.channel) + "</span></div><h3><a href=\"discussion.html?id=" + esc(d.id) + "\">" + esc(d.title) + "</a></h3>" +
          '<div class="person" style="margin:6px 0 4px"><span class="av" aria-hidden="true">' + esc(a.initials) + '</span><div><a href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + '</a><div class="meta small muted">Last reply ' + fmtStamp(d.last) + "</div></div></div>" +
          '<div class="foot-row">' + stat("reply", d.replies, "replies") + stat("lantern", d.lanterns, "lanterns") + "</div></article>";
      }).join("");
      var counts = {}; D.discussions.forEach(function (d) { counts[d.channel] = (counts[d.channel] || 0) + 1; });
      $("#channels").innerHTML = D.practices.map(function (p) { return "<li><span>" + esc(p) + '</span><span class="meta">' + (counts[p] || 0) + " threads" + (D.live ? "" : " (example)") + "</span></li>"; }).join("");
    },

    discussion: function () {
      var D = window.ND;
      var d = byId(D.discussions, param("id")) || D.discussions[0];
      if (!d) return;
      var a = byId(D.contributors, d.author) || unknownPerson(d.author);
      document.title = d.title + " · Night Desk";
      if ($("#d-channel")) $("#d-channel").textContent = d.channel;
      if ($("#d-title")) $("#d-title").textContent = d.title;
      if ($("#d-meta")) $("#d-meta").innerHTML = 'Started by <a class="link" href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + "</a> · last reply " + fmtStamp(d.last);
      var thread = d.thread || [];
      if ($("#d-thread")) {
        $("#d-thread").innerHTML = thread.length
          ? thread.map(function (m) {
            var c = byId(D.contributors, m.who) || unknownPerson(m.who);
            return '<li><span class="av" aria-hidden="true">' + esc(c.initials) + '</span><div><a class="link" href="contributor.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a> <span class="when">· ' + fmtStamp(m.when) + "</span><p>" + esc(m.text) + "</p></div></li>";
          }).join("")
          : '<li><p class="muted">No replies yet. Be the first.</p></li>';
      }
      if ($("#d-stats")) $("#d-stats").innerHTML = stat("reply", d.replies, "replies") + " " + stat("lantern", d.lanterns, "lanterns");
    },

    about: function () {},

    account: function () {
      var D = window.ND;
      var box = $("#account-body");
      if (!box) return;
      if (!D.live) {
        box.innerHTML = '<p class="muted">Sign-in is not connected yet. Paste the hosted project URL and anon key in <code>config.js</code> to enable it. See SETUP.md.</p>';
        return;
      }
      if (!D.me) {
        box.innerHTML = '<p class="muted">Sign in from the home page with a magic link to open your desk.</p><p><a class="btn sm" href="index.html#join">Join the desk</a></p>';
        return;
      }
      var me = D.me;
      box.innerHTML =
        '<div class="profile-head"><span class="av lg">' + esc(me.initials) + '</span><div><p class="eyebrow kicker">Your desk</p><h1 class="page" style="margin-bottom:8px">' + esc(me.name) + '</h1><p class="muted">' + esc(me.role) + (me.base ? " · " + me.base : "") + '</p></div></div>' +
        '<form id="profile-form" class="stack-form" style="margin-top:24px">' +
        '<label>Display name<input name="name" value="' + esc(me.name) + '" required></label>' +
        '<label>Role title<input name="role_title" value="' + esc(me.roleTitle || "") + '"></label>' +
        '<label>Base (city, anonymised)<input name="base" value="' + esc(me.base || "") + '"></label>' +
        '<label>Bio<textarea name="bio">' + esc(me.bio || "") + "</textarea></label>" +
        '<div class="actions"><button class="btn" type="submit">Save profile</button>' +
        '<button class="btn ghost" type="button" data-action="signout">Sign out</button></div></form>' +
        '<div class="panel" style="margin-top:28px"><h2>Your toolkits</h2><div class="grid g2" id="my-toolkits"></div></div>';
      var mine = (D.mine || []).concat(D.toolkits.filter(function (t) { return t.author === me.id; }));
      var seen = {};
      mine = mine.filter(function (t) { if (seen[t.id]) return false; seen[t.id] = 1; return true; });
      $("#my-toolkits").innerHTML = mine.length ? mine.map(toolkitCard).join("") : '<p class="muted">None yet. <a class="link" href="submit.html">Submit a toolkit</a>.</p>';
    },

    submit: function () {
      var D = window.ND;
      var form = $("#submit-form");
      if (!form) return;
      ["practice", "format", "sector"].forEach(function (k) {
        var sel = $("#s-" + k);
        if (!sel) return;
        var list = D[k === "practice" ? "practices" : k + "s"];
        sel.innerHTML = list.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");
      });
    },

    admin: function () {
      var D = window.ND;
      var box = $("#admin-body");
      if (!box) return;
      if (!D.live || !D.me || D.me.appRole !== "admin") {
        box.innerHTML = '<p class="muted">Admin only. Promote your profile with the SQL in SETUP.md after you sign in.</p>';
        return;
      }
      var pending = D.queue || [];
      var reports = D.reports || [];
      box.innerHTML =
        (pending.length ? '<ul class="rows">' + pending.map(function (t) {
          return '<li><div><a href="toolkit.html?id=' + esc(t.id) + '">' + esc(t.title) + '</a><div class="meta">' + esc(t.practice) + " · " + esc(t.authorName || "") + "</div></div>" +
            '<div class="actions"><button class="btn sm" type="button" data-action="approve" data-id="' + esc(t.uuid) + '">Approve</button>' +
            '<button class="btn ghost sm" type="button" data-action="reject" data-id="' + esc(t.uuid) + '">Reject</button></div></li>';
        }).join("") + "</ul>" : '<p class="muted">Nothing waiting.</p>') +
        "<h2 style=\"margin-top:32px\">Reports</h2>" +
        (reports.length ? '<ul class="rows">' + reports.map(function (r) {
          return "<li><div><strong>" + esc(r.target_type) + "</strong><div class=\"meta\">" + esc(r.reason) + " · " + fmtStamp(r.created_at) + "</div></div>" +
            '<span class="meta">' + esc(r.status) + "</span></li>";
        }).join("") + "</ul>" : '<p class="muted">No open reports.</p>');
    }
  };

  function start() {
    if (started) return;
    started = true;
    var page = document.body.getAttribute("data-page");
    if (pages[page]) pages[page]();
  }

  /* ---------- shell behaviour ---------- */
  var mb = $(".menu-btn");
  if (mb) mb.addEventListener("click", function () { var l = $(".nav-links"); var open = l.classList.toggle("open"); mb.setAttribute("aria-expanded", String(open)); });

  window.NDApp = { start: start, toolkitCard: toolkitCard, fmtDate: fmtDate, esc: esc };

  function autoStart() {
    if (window.__ND_MODULE_OK) return;
    start();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart);
  } else {
    autoStart();
  }
})();
