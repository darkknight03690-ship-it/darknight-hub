/* Night Desk motion — pointer glow, card tilt, magnetic buttons, reveals. Vanilla JS. Does not touch mascot.js. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches && window.matchMedia("(hover: hover)").matches;
  var root = document.documentElement;

  function qs(sel, el) { return (el || document).querySelector(sel); }
  function qsa(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  function splitHeadline(h1) {
    if (!h1 || h1.getAttribute("data-nd-split")) return;
    h1.setAttribute("data-nd-split", "1");
    var i = 0;
    Array.prototype.slice.call(h1.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var parts = node.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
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
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("nd-in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    function mark(el, delay) {
      if (!el || el.classList.contains("nd-reveal")) return;
      el.classList.add("nd-reveal");
      if (delay) el.style.setProperty("--d", delay + "ms");
      io.observe(el);
    }

    qsa(".block, .strip, .status-list, .draft-banner, .join, .clock").forEach(function (el, n) {
      mark(el, Math.min(n, 6) * 40);
    });
    qsa(".grid").forEach(function (grid) {
      Array.prototype.forEach.call(grid.children, function (el, n) {
        if (el.nodeType === 1) mark(el, n * 70);
      });
    });
  }

  if (reduce) {
    qsa(".hero h1, .page-hero h1").forEach(splitHeadline);
    qsa(".nd-word").forEach(function (w) { w.style.animation = "none"; w.style.opacity = "1"; w.style.transform = "none"; });
    return;
  }

  root.classList.add("nd-live");

  qsa(".hero h1, .page-hero h1").forEach(splitHeadline);
  reveals();

  var grain = document.createElement("div");
  grain.className = "nd-grain";
  grain.setAttribute("aria-hidden", "true");
  document.body.appendChild(grain);

  var mx = window.innerWidth * 0.62, my = 180, cx = mx, cy = my, rx = mx, ry = my;
  var lastCard = null, lastBtn = null, running = false, hoveringUi = false;
  var hero = qs(".hero");

  var spot = document.createElement("div");
  spot.className = "nd-spot";
  spot.setAttribute("aria-hidden", "true");
  document.body.appendChild(spot);

  var cursor = null, ring = null;
  if (fine) {
    root.classList.add("nd-cursor-on");
    cursor = document.createElement("div");
    cursor.className = "nd-cursor";
    cursor.setAttribute("aria-hidden", "true");
    ring = document.createElement("div");
    ring.className = "nd-cursor-ring";
    ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);
    document.body.appendChild(ring);
  }

  function resetCard(card) {
    if (!card) return;
    card.style.removeProperty("--rx");
    card.style.removeProperty("--ry");
    card.style.removeProperty("--mx");
    card.style.removeProperty("--my");
  }
  function resetBtn(btn) {
    if (!btn) return;
    btn.style.transform = "";
  }

  function tick() {
    running = true;
    cx += (mx - cx) * 0.22;
    cy += (my - cy) * 0.22;
    rx += (mx - rx) * 0.12;
    ry += (my - ry) * 0.12;
    root.style.setProperty("--spot-x", cx.toFixed(1) + "px");
    root.style.setProperty("--spot-y", cy.toFixed(1) + "px");
    if (hero) {
      var dx = (mx / window.innerWidth - 0.5) * 16;
      var dy = (my / window.innerHeight - 0.3) * 10 + window.scrollY * 0.08;
      hero.style.setProperty("--grid-x", dx.toFixed(1) + "px");
      hero.style.setProperty("--grid-y", dy.toFixed(1) + "px");
    }
    if (cursor) cursor.style.transform = "translate3d(" + (mx - 4) + "px," + (my - 4) + "px,0)";
    if (ring) ring.style.transform = "translate3d(" + (rx - 17) + "px," + (ry - 17) + "px,0) scale(" + (hoveringUi ? 1.28 : 1) + ")";

    if (lastCard) {
      var cr = lastCard.getBoundingClientRect();
      var x = mx - cr.left, y = my - cr.top;
      lastCard.style.setProperty("--mx", x.toFixed(1) + "px");
      lastCard.style.setProperty("--my", y.toFixed(1) + "px");
      var px = (x / Math.max(cr.width, 1)) * 2 - 1;
      var py = (y / Math.max(cr.height, 1)) * 2 - 1;
      lastCard.style.setProperty("--rx", (-py * 5).toFixed(2) + "deg");
      lastCard.style.setProperty("--ry", (px * 6).toFixed(2) + "deg");
    }
    if (lastBtn) {
      var br = lastBtn.getBoundingClientRect();
      var bx = mx - (br.left + br.width / 2);
      var by = my - (br.top + br.height / 2);
      lastBtn.style.transform = "translate3d(" + (bx * 0.16).toFixed(1) + "px," + (by * 0.2).toFixed(1) + "px,0)";
    }

    var moving = Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15 || lastCard || lastBtn;
    if (moving) requestAnimationFrame(tick);
    else running = false;
  }

  function kick() { if (!running) requestAnimationFrame(tick); }

  document.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    mx = e.clientX;
    my = e.clientY;
    var t = e.target;
    var card = t && t.closest ? t.closest(".card") : null;
    var btn = t && t.closest ? t.closest(".btn") : null;
    hoveringUi = !!(card || btn || (t && t.closest && t.closest("a, button")));
    if (ring) ring.classList.toggle("is-hot", hoveringUi);
    if (card !== lastCard) { resetCard(lastCard); lastCard = card; }
    if (btn !== lastBtn) { resetBtn(lastBtn); lastBtn = btn; }
    kick();
  }, { passive: true });

  document.addEventListener("pointerleave", function () {
    resetCard(lastCard); lastCard = null;
    resetBtn(lastBtn); lastBtn = null;
    hoveringUi = false;
  });
  document.addEventListener("pointerdown", function () {
    if (cursor) cursor.classList.add("is-down");
    if (ring) ring.classList.add("is-down");
  });
  document.addEventListener("pointerup", function () {
    if (cursor) cursor.classList.remove("is-down");
    if (ring) ring.classList.remove("is-down");
  });
  window.addEventListener("scroll", function () { kick(); }, { passive: true });
})();
