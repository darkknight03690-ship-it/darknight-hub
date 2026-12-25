/* Landing page: pinned night, framed snippets. Vanilla JS. Does not touch mascot.js. */
(function () {
  "use strict";
  if (!document.body || !document.body.classList.contains("lp")) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches && window.matchMedia("(hover: hover)").matches;

  function viewSize() {
    var vv = window.visualViewport;
    return {
      w: (vv && vv.width) || window.innerWidth,
      h: (vv && vv.height) || window.innerHeight
    };
  }

  function dockH() {
    var dock = document.querySelector(".dock");
    if (!dock) return 0;
    var cs = window.getComputedStyle(dock);
    if (cs.display === "none" || cs.position !== "fixed") return 0;
    return dock.getBoundingClientRect().height || 0;
  }

  function clearBottom() {
    return viewSize().h - dockH();
  }

  function visibleAboveDock(el) {
    var r = el.getBoundingClientRect();
    var bot = clearBottom();
    return Math.max(0, Math.min(r.bottom, bot) - Math.max(r.top, 0));
  }

  function onScroll() {
    var scenes = document.querySelectorAll(".scene");
    var mid = clearBottom() * 0.42;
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
        if (en.isIntersecting || en.intersectionRatio > 0 || en.boundingClientRect.top < clearBottom()) {
          en.target.classList.add("nd-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: [0, 0.01, 0.08], rootMargin: "16% 0px 16% 0px" });
    var els = document.querySelectorAll(".lp-block, .scene, .snip");
    function revealPending() {
      for (var i = 0; i < els.length; i++) {
        if (els[i].classList.contains("nd-in")) continue;
        if (els[i].getBoundingClientRect().top < clearBottom()) {
          els[i].classList.add("nd-in");
          io.unobserve(els[i]);
        }
      }
    }
    for (var i = 0; i < els.length; i++) {
      els[i].classList.add("lp-reveal");
      if (els[i].getBoundingClientRect().top < clearBottom()) els[i].classList.add("nd-in");
      else io.observe(els[i]);
    }
    window.addEventListener("scroll", revealPending, { passive: true });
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
    function shouldPlay(el) {
      var r = el.getBoundingClientRect();
      if (r.bottom <= 0) return true;
      var bits = el.querySelectorAll(".type-line, .bubble, .feed li, .slide, .found, .flame, .diff .add, .snip-commits li, .snip-grid, .snip-checks li");
      if (!bits.length) return visibleAboveDock(el) >= 48;
      for (var b = 0; b < bits.length; b++) {
        if (visibleAboveDock(bits[b]) > 12) return true;
      }
      return false;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!shouldPlay(en.target)) return;
        en.target.classList.add("is-play");
        io.unobserve(en.target);
      });
    }, { threshold: [0, 0.01, 0.08, 0.2, 0.4, 0.6], rootMargin: "0px 0px 0px 0px" });
    function playPending() {
      for (var j = 0; j < nodes.length; j++) {
        if (nodes[j].classList.contains("is-play")) continue;
        if (shouldPlay(nodes[j])) {
          nodes[j].classList.add("is-play");
          io.unobserve(nodes[j]);
        }
      }
    }
    for (var j = 0; j < nodes.length; j++) {
      if (shouldPlay(nodes[j])) nodes[j].classList.add("is-play");
      else io.observe(nodes[j]);
    }
    window.addEventListener("scroll", playPending, { passive: true });
  }

  function parallax() {
    if (!fine) return;
    var nodes = document.querySelectorAll(".snip.is-play .snip-body");
    var mid = window.innerHeight / 2;
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = (r.top + r.height / 2 - mid) / Math.max(window.innerHeight, 1);
      nodes[i].style.transform = "translateY(" + (d * -10).toFixed(1) + "px)";
    }
  }

  grids();
  splitHero();
  reveals();
  snips();
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();
