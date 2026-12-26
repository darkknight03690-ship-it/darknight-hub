/* Dark Night — subtle emerald smoke/mist background. Zero dependencies, portable.
   Usage: <script src="assets/smoke.js" defer><\/script>
   Optional: <script src="assets/smoke.js" defer data-intensity="0.8"><\/script>
   Respects prefers-reduced-motion (draws one still frame). Pauses when the tab is hidden. */
(function () {
  "use strict";
  if (window.__dnSmokeMounted) return;
  window.__dnSmokeMounted = true;

  var self = document.currentScript;
  var intensity = parseFloat(self && self.getAttribute("data-intensity")) || 1;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  function mount() {
    if (document.getElementById("dn-smoke")) return;
    var canvas = document.createElement("canvas");
    canvas.id = "dn-smoke";
    canvas.setAttribute("aria-hidden", "true");
    var st = canvas.style;
    st.position = "fixed"; st.inset = "0"; st.top = "0"; st.left = "0";
    st.width = "100%"; st.height = "100%";
    st.pointerEvents = "none"; st.zIndex = "-1";
    document.body.insertBefore(canvas, document.body.firstChild);

    // Keep the obsidian base on <html> and let <body> be transparent so the mist sits behind content.
    var base = document.createElement("style");
    base.id = "dn-smoke-style";
    base.textContent = "html{background:#050505}body{background-color:transparent!important}";
    document.head.appendChild(base);

    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0;

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", function () { resize(); draw(lastT); });

    // Soft layered plumes: emerald #00C853 and deep green #004D25, opacity 0.05–0.14.
    var plumes = [
      { x: 0.18, y: 0.30, r: 0.55, c: "0,200,83",  a: 0.10, sx: 0.000021, sy: 0.000013, px: 0.0, py: 1.3, dx: 0.10, dy: 0.06 },
      { x: 0.78, y: 0.22, r: 0.48, c: "0,77,37",   a: 0.14, sx: 0.000017, sy: 0.000019, px: 2.1, py: 0.4, dx: 0.12, dy: 0.07 },
      { x: 0.55, y: 0.75, r: 0.62, c: "0,200,83",  a: 0.06, sx: 0.000013, sy: 0.000011, px: 4.0, py: 2.6, dx: 0.14, dy: 0.05 },
      { x: 0.30, y: 0.85, r: 0.42, c: "0,77,37",   a: 0.13, sx: 0.000019, sy: 0.000015, px: 1.2, py: 3.7, dx: 0.09, dy: 0.08 },
      { x: 0.88, y: 0.70, r: 0.38, c: "0,200,83",  a: 0.05, sx: 0.000023, sy: 0.000017, px: 5.2, py: 0.9, dx: 0.08, dy: 0.06 },
      { x: 0.50, y: 0.12, r: 0.36, c: "0,77,37",   a: 0.11, sx: 0.000015, sy: 0.000021, px: 3.3, py: 4.4, dx: 0.11, dy: 0.04 }
    ];

    var lastT = 0;
    function draw(t) {
      lastT = t;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      var m = Math.max(W, H);
      for (var i = 0; i < plumes.length; i++) {
        var p = plumes[i];
        var cx = (p.x + Math.sin(t * p.sx + p.px) * p.dx) * W;
        var cy = (p.y + Math.cos(t * p.sy + p.py) * p.dy) * H;
        var breathe = 1 + 0.08 * Math.sin(t * 0.00009 + p.px);
        var rad = p.r * m * 0.6 * breathe;
        var alpha = Math.max(0.05, Math.min(0.14, p.a * intensity));
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, "rgba(" + p.c + "," + alpha.toFixed(3) + ")");
        g.addColorStop(0.45, "rgba(" + p.c + "," + (alpha * 0.45).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + p.c + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }

    var raf = 0, running = false;
    function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
    function start() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    if (reduce && reduce.matches) { draw(12000); }
    else { start(); }

    document.addEventListener("visibilitychange", function () {
      if (reduce && reduce.matches) return;
      if (document.hidden) stop(); else start();
    });
    if (reduce && reduce.addEventListener) {
      reduce.addEventListener("change", function () {
        if (reduce.matches) { stop(); draw(12000); } else { start(); }
      });
    }
  }

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
})();
