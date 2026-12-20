/* Night Desk motion — pointer glow, card tilt, magnetic buttons, reveals. Does not touch mascot.js. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches && window.matchMedia("(hover: hover)").matches;
  var root = document.documentElement;

  function qsa(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  function reveals() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("nd-in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px 0px 0px", threshold: 0 });

    function mark(el, delay) {
      if (!el || el.classList.contains("nd-reveal") || el.classList.contains("lp-reveal")) return;
      el.classList.add("nd-reveal");
      if (delay) el.style.setProperty("--d", delay + "ms");
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        el.classList.add("nd-in");
        return;
      }
      io.observe(el);
    }

    qsa(".strip, .join, .status-list, .draft-banner").forEach(function (el) { mark(el, 0); });
    qsa(".grid").forEach(function (grid) {
      if (grid.closest && grid.closest(".lp")) return;
      Array.prototype.forEach.call(grid.children, function (el, n) {
        if (el.nodeType === 1) mark(el, Math.min(n, 8) * 55);
      });
    });
  }

  if (reduce) return;

  root.classList.add("nd-live");
  reveals();

  if (!fine) return;

  var mx = window.innerWidth * 0.62, my = 160, cx = mx, cy = my, rx = mx, ry = my;
  var lastCard = null, lastBtn = null, running = false, hoveringUi = false;
  var hero = document.querySelector(".hero");

  root.classList.add("nd-cursor-on");
  var spot = document.createElement("div");
  spot.className = "nd-spot";
  spot.setAttribute("aria-hidden", "true");
  document.body.appendChild(spot);

  var cursor = document.createElement("div");
  cursor.className = "nd-cursor";
  cursor.setAttribute("aria-hidden", "true");
  var ring = document.createElement("div");
  ring.className = "nd-cursor-ring";
  ring.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursor);
  document.body.appendChild(ring);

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
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function tick() {
    running = true;
    cx += (mx - cx) * 0.2;
    cy += (my - cy) * 0.2;
    rx += (mx - rx) * 0.12;
    ry += (my - ry) * 0.12;
    root.style.setProperty("--spot-x", cx.toFixed(1) + "px");
    root.style.setProperty("--spot-y", cy.toFixed(1) + "px");
    if (hero) {
      hero.style.setProperty("--grid-x", ((mx / window.innerWidth - 0.5) * 14).toFixed(1) + "px");
      hero.style.setProperty("--grid-y", ((my / Math.max(window.innerHeight, 1) - 0.3) * 8).toFixed(1) + "px");
    }
    cursor.style.transform = "translate3d(" + (mx - 4) + "px," + (my - 4) + "px,0)";
    ring.style.transform = "translate3d(" + (rx - 17) + "px," + (ry - 17) + "px,0) scale(" + (hoveringUi ? 1.25 : 1) + ")";

    if (lastCard) {
      var cr = lastCard.getBoundingClientRect();
      var x = mx - cr.left, y = my - cr.top;
      lastCard.style.setProperty("--mx", x.toFixed(1) + "px");
      lastCard.style.setProperty("--my", y.toFixed(1) + "px");
      var px = (x / Math.max(cr.width, 1)) * 2 - 1;
      var py = (y / Math.max(cr.height, 1)) * 2 - 1;
      lastCard.style.setProperty("--rx", clamp(-py * 4, -4, 4).toFixed(2) + "deg");
      lastCard.style.setProperty("--ry", clamp(px * 4, -4, 4).toFixed(2) + "deg");
    }
    if (lastBtn) {
      var br = lastBtn.getBoundingClientRect();
      var bx = mx - (br.left + br.width / 2);
      var by = my - (br.top + br.height / 2);
      lastBtn.style.transform = "translate3d(" + clamp(bx * 0.12, -6, 6).toFixed(1) + "px," + clamp(by * 0.12, -6, 6).toFixed(1) + "px,0)";
    }

    if (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2 || lastCard || lastBtn) requestAnimationFrame(tick);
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
    ring.classList.toggle("is-hot", hoveringUi);
    if (card !== lastCard) { resetCard(lastCard); lastCard = card; }
    if (btn !== lastBtn) { resetBtn(lastBtn); lastBtn = btn; }
    kick();
  }, { passive: true });

  document.addEventListener("pointerleave", function () {
    resetCard(lastCard); lastCard = null;
    resetBtn(lastBtn); lastBtn = null;
    hoveringUi = false;
  });
  window.addEventListener("scroll", kick, { passive: true });
})();
