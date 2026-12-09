/* Night Desk — renders pages from data.js (example data only). Vanilla JS, no build step. */
(function () {
  "use strict";
  var D = window.ND;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  var $ = function (sel) { return document.querySelector(sel); };
  var byId = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  var person = function (id) { return byId(D.contributors, id); };
  var param = function (k) { return new URLSearchParams(location.search).get(k); };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var fmtDate = function (iso) { var p = iso.slice(0, 10).split("-"); return parseInt(p[2], 10) + " " + MONTHS[parseInt(p[1], 10) - 1] + " " + p[0]; };
  var fmtStamp = function (s) { return fmtDate(s) + (s.length > 10 ? ", " + s.slice(11) : ""); };

  var ICON = {
    lantern: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 1.5h4M8 1.5v1.5" stroke="#14C370" stroke-width="1.4" stroke-linecap="round"/><rect x="4" y="3.5" width="8" height="9" rx="2.5" fill="none" stroke="#14C370" stroke-width="1.4"/><path d="M8 6.2c1 1.1 1.2 2 0 3.6-1.2-1.6-1-2.5 0-3.6z" fill="#14C370"/><path d="M5.5 14.5h5" stroke="#14C370" stroke-width="1.4" stroke-linecap="round"/></svg>',
    adapt: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="8" height="9" rx="2" fill="none" stroke="#B9B9B9" stroke-width="1.4"/><rect x="6" y="5" width="8" height="9" rx="2" fill="#161616" stroke="#14C370" stroke-width="1.4"/></svg>',
    reply: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" fill="none" stroke="#B9B9B9" stroke-width="1.4" stroke-linejoin="round"/></svg>'
  };
  var stat = function (icon, n, label) {
    return '<span class="stat" title="Sample content">' + ICON[icon] + "<span>" + esc(n) + ' <span class="sr">' + esc(label) + " (sample content)</span></span></span>";
  };

  /* ---------- shared components ---------- */
  function toolkitCard(t) {
    var a = person(t.author);
    return '<article class="card">' +
      '<div class="tags"><span class="tag">' + esc(t.practice) + '</span><span class="tag dim">' + esc(t.format) + '</span><span class="tag dim">Example</span></div>' +
      '<h3><a href="toolkit.html?id=' + esc(t.id) + '">' + esc(t.title) + "</a></h3>" +
      "<p>" + esc(t.summary) + "</p>" +
      '<p class="small muted">By <a class="link" href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + "</a></p>" +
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
    return '<ul class="rows">' + list.map(function (d) {
      var a = person(d.author);
      return '<li><div><a href="community.html#' + esc(d.id) + '">' + esc(d.title) + '</a><div class="meta">' + esc(d.channel) + " · started by " + esc(a.name) + " · last reply " + fmtStamp(d.last) + "</div></div>" +
        '<div class="meta">' + stat("reply", d.replies, "replies") + " &nbsp; " + stat("lantern", d.lanterns, "lanterns") + "</div></li>";
    }).join("") + "</ul>";
  }
  function contributorCard(c, rank) {
    return '<article class="card"><div class="tags"><span class="tag dim">Example</span></div><div class="person"><span class="av" aria-hidden="true">' + esc(c.initials) + "</span><div>" +
      '<a href="contributor.html?id=' + esc(c.id) + '">' + esc(c.name) + '</a><div class="small muted">' + esc(c.role) + " (example)</div></div></div>" +
      '<div class="foot-row" style="margin-top:16px"><span>#' + rank + "</span>" + stat("lantern", c.lanterns, "lanterns") + "<span>" + c.contributions + " contributions (example)</span></div></article>";
  }
  var sortByLanterns = function (a, b) { return b.lanterns - a.lanterns; };

  /* ---------- pages ---------- */
  var pages = {
    home: function () {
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
      var t = byId(D.toolkits, param("id") || "steerco-pack") || byId(D.toolkits, "steerco-pack");
      var a = person(t.author);
      document.title = t.title + " · Night Desk";
      $("#tk-tags").innerHTML = '<span class="tag">' + esc(t.practice) + '</span><span class="tag dim">' + esc(t.format) + '</span><span class="tag dim">' + esc(t.sector) + "</span>";
      $("#tk-title").textContent = t.title;
      $("#tk-summary").textContent = t.summary;
      $("#tk-overview").innerHTML = (t.overview || [t.summary]).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      var files = t.files || [{ name: t.title, type: t.format, size: "Example file" }];
      $("#tk-files").innerHTML = files.map(function (f) { return "<li><span>" + esc(f.name) + '</span><span class="meta">' + esc(f.type) + " · " + esc(f.size) + "</span></li>"; }).join("");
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
      $("#all-insights").innerHTML = D.insights.map(insightCard).join("");
    },

    article: function () {
      var i = byId(D.insights, param("id") || "night-before-steerco") || D.insights[0];
      var a = person(i.author);
      document.title = i.title + " · Night Desk";
      $("#ar-tag").textContent = i.tag;
      $("#ar-title").textContent = i.title;
      $("#ar-meta").innerHTML = 'By <a class="link" href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + "</a> · " + fmtDate(i.date) + " · " + esc(i.read) + " read";
      var body = i.body ? i.body.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") :
        '<p class="lead">' + esc(i.excerpt) + '</p><p class="muted">Only the featured article has full text. <a class="link" href="article.html?id=night-before-steerco">Read the featured article</a>.</p>';
      if (i.checklist) body += '<h2 style="font-size:24px;margin-top:32px">Before you close the laptop</h2><ul class="checklist">' + i.checklist.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>";
      $("#ar-body").innerHTML = body;
      $("#ar-more").innerHTML = D.insights.filter(function (x) { return x.id !== i.id; }).slice(0, 3).map(insightCard).join("");
    },

    library: function () {
      $("#pubs").innerHTML = D.publications.map(pubCard).join("");
    },

    contributor: function () {
      var c = person(param("id") || "lena-marsh") || person("lena-marsh");
      document.title = c.name + " · Night Desk";
      $("#c-av").textContent = c.initials;
      $("#c-name").textContent = c.name;
      $("#c-role").textContent = c.role + " · " + c.base;
      $("#c-bio").textContent = c.bio;
      var tks = D.toolkits.filter(function (t) { return t.author === c.id; });
      var helped = D.toolkits.filter(function (t) { return t.author !== c.id && t.contributors.indexOf(c.id) > -1; });
      $("#c-stats").innerHTML = "<div><strong>" + c.lanterns + "</strong>Lanterns received</div><div><strong>" + c.contributions + "</strong>Contributions</div><div><strong>" + tks.length + "</strong>Toolkits authored</div><div><strong>" + fmtDate(c.joined) + "</strong>Joined</div>";
      $("#c-practices").innerHTML = c.practices.map(function (p) { return '<a class="tag" href="toolkits.html?practice=' + encodeURIComponent(p) + '">' + esc(p) + "</a>"; }).join("");
      $("#c-toolkits").innerHTML = tks.map(toolkitCard).join("") || '<p class="muted">No toolkits authored yet (example).</p>';
      $("#c-helped").innerHTML = helped.length ? '<ul class="rows">' + helped.map(function (t) { return '<li><a href="toolkit.html?id=' + esc(t.id) + '">' + esc(t.title) + '</a><span class="meta">Contributed improvements · version ' + esc(t.version) + "</span></li>"; }).join("") + "</ul>" : '<p class="muted">No contributions to other toolkits yet (example).</p>';
      // night-hours activity: deterministic example values from seed
      var s = c.seed, rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      var cells = "", total = 0;
      for (var i = 0; i < 26 * 7; i++) { var r = rnd(), lvl = r < 0.42 ? 0 : r < 0.64 ? 1 : r < 0.82 ? 2 : r < 0.94 ? 3 : 4; if (lvl) total++; cells += '<span class="' + (lvl ? "l" + lvl : "") + '"></span>'; }
      $("#c-nights").innerHTML = cells;
      $("#c-nights").setAttribute("aria-label", "Example night-hours activity: active on " + total + " of 182 nights in the last 26 weeks");
      $("#c-nights-sum").textContent = "Active on " + total + " of 182 nights in the last 26 weeks (example values).";
      var hours = ["20:00", "21:00", "22:00", "23:00", "00:00", "01:00", "02:00", "03:00", "04:00"], bars = "";
      hours.forEach(function (h) { var v = 15 + Math.round(rnd() * 85); bars += '<div><i style="height:' + v + '%" title="' + h + '"></i><b>' + h + "</b></div>"; });
      $("#c-hours").innerHTML = bars;
    },

    community: function () {
      $("#all-discussions").innerHTML = D.discussions.map(function (d) {
        var a = person(d.author);
        return '<article class="card" id="' + esc(d.id) + '"><div class="tags"><span class="tag">' + esc(d.channel) + "</span></div><h3>" + esc(d.title) + "</h3>" +
          '<div class="person" style="margin:6px 0 4px"><span class="av" aria-hidden="true">' + esc(a.initials) + '</span><div><a href="contributor.html?id=' + esc(a.id) + '">' + esc(a.name) + '</a><div class="meta small muted">Last reply ' + fmtStamp(d.last) + "</div></div></div>" +
          '<div class="foot-row">' + stat("reply", d.replies, "replies") + stat("lantern", d.lanterns, "lanterns") + "</div></article>";
      }).join("");
      var counts = {}; D.discussions.forEach(function (d) { counts[d.channel] = (counts[d.channel] || 0) + 1; });
      $("#channels").innerHTML = D.practices.map(function (p) { return "<li><span>" + esc(p) + '</span><span class="meta">' + (counts[p] || 0) + " threads (example)</span></li>"; }).join("");
    },

    about: function () {}
  };

  /* ---------- shell behaviour ---------- */
  var mb = $(".menu-btn");
  if (mb) mb.addEventListener("click", function () { var l = $(".nav-links"); var open = l.classList.toggle("open"); mb.setAttribute("aria-expanded", String(open)); });

  var page = document.body.getAttribute("data-page");
  if (pages[page]) pages[page]();
})();
