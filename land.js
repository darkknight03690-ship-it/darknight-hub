/* Landing page: lantern sky, pinned night, framed snippets. Vanilla JS. Does not touch mascot.js. */
(function () {
  "use strict";
  if (!document.body || !document.body.classList.contains("lp")) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches && window.matchMedia("(hover: hover)").matches;
  var canvas = document.getElementById("sky");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var stars = [];
  var w = 0, h = 0, progress = 0;

  function resize() {
    if (!canvas) return;
    w = canvas.width = window.innerWidth * (window.devicePixelRatio || 1);
    h = canvas.height = window.innerHeight * (window.devicePixelRatio || 1);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    if (!stars.length) {
      for (var i = 0; i < 80; i++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() });
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    var dpr = window.devicePixelRatio || 1;
    var n = reduce ? 3 : 1 + Math.floor(progress * 22);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (var s = 0; s < stars.length; s++) {
      var st = stars[s];
      ctx.globalAlpha = 0.15 + st.r * 0.25;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h * 0.72, (0.6 + st.r) * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (var i = 0; i < n; i++) {
      var x = (0.08 + (i * 0.37) % 0.84) * w;
      var y = (0.12 + (i * 0.19) % 0.55) * h;
      var rad = (3 + (i % 3)) * dpr;
      var g = ctx.createRadialGradient(x, y, 0, x, y, rad * 8);
      g.addColorStop(0, "rgba(20,195,112,0.55)");
      g.addColorStop(1, "rgba(20,195,112,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#14C370";
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function onScroll() {
    var max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    progress = Math.min(Math.max(window.scrollY / max, 0), 1);
    if (!reduce) document.documentElement.style.setProperty("--dawn", progress.toFixed(3));
    var scenes = document.querySelectorAll(".scene");
    var mid = window.innerHeight * 0.42;
    var active = null;
    for (var i = 0; i < scenes.length; i++) {
      var r = scenes[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) active = scenes[i];
    }
    if (active) {
      var t = active.getAttribute("data-t");
      var items = document.querySelectorAll(".night-rail li");
      for (var j = 0; j < items.length; j++) {
        var a = items[j].querySelector("time");
        items[j].classList.toggle("is-on", a && a.textContent === t);
      }
    }
    if (!reduce) {
      draw();
      parallax();
    }
  }

  function splitHero() {
    if (reduce) return;
    var h1 = document.querySelector(".lp-hero h1");
    if (!h1 || h1.getAttribute("data-nd-split")) return;
    h1.setAttribute("data-nd-split", "1");
    var i = 0;
    Array.prototype.slice.call(h1.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var parts = node.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          var s = document.createElement("span");
          s.className = "nd-word";
          s.style.setProperty("--i", String(i++));
          s.textContent = part;
          frag.appendChild(s);
        });
        h1.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        node.classList.add("nd-word");
        node.style.setProperty("--i", String(i++));
      }
    });
  }

  function reveals() {
    if (reduce) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("nd-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    var els = document.querySelectorAll(".lp-block, .scene, .snip");
    for (var i = 0; i < els.length; i++) {
      els[i].classList.add("lp-reveal");
      var r = els[i].getBoundingClientRect();
      if (r.top < window.innerHeight) els[i].classList.add("nd-in");
      else io.observe(els[i]);
    }
  }

  function grids() {
    var grids = document.querySelectorAll(".snip-grid[data-cells]");
    for (var g = 0; g < grids.length; g++) {
      var n = parseInt(grids[g].getAttribute("data-cells"), 10) || 24;
      var html = "";
      for (var k = 0; k < n; k++) html += "<i" + (k % 5 === 0 ? " class='on'" : "") + "></i>";
      grids[g].innerHTML = html;
    }
  }

  function snips() {
    var nodes = document.querySelectorAll(".snip");
    if (!nodes.length) return;
    if (reduce) {
      for (var i = 0; i < nodes.length; i++) nodes[i].classList.add("is-play");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-play");
        io.unobserve(en.target);
      });
    }, { threshold: 0.28 });
    for (var j = 0; j < nodes.length; j++) io.observe(nodes[j]);
  }

  function parallax() {
    var nodes = document.querySelectorAll(".snip.is-play .snip-body");
    var mid = window.innerHeight / 2;
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = (r.top + r.height / 2 - mid) / Math.max(window.innerHeight, 1);
      nodes[i].style.transform = "translateY(" + (d * -10).toFixed(1) + "px)";
    }
  }

  function spotlight() {
    if (reduce || !fine) return;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      var snip = e.target && e.target.closest ? e.target.closest(".snip") : null;
      if (!snip) return;
      var r = snip.getBoundingClientRect();
      snip.style.setProperty("--mx", (e.clientX - r.left).toFixed(1) + "px");
      snip.style.setProperty("--my", (e.clientY - r.top).toFixed(1) + "px");
    }, { passive: true });
  }

  resize();
  grids();
  splitHero();
  reveals();
  snips();
  spotlight();
  onScroll();
  draw();
  window.addEventListener("resize", function () { resize(); draw(); }, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
})();
