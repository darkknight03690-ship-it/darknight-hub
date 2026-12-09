/* Night Desk bat mascot — inline SVG, pointer tracking, idle blink. Vanilla JS. */
(function () {
  "use strict";

  class NightDeskMascot {
    static PATH = "M 62.50 12.53 Q 62.50 12.53 63.52 12.53 Q 64.55 12.53 65.12 12.96 Q 65.69 13.39 65.81 14.25 Q 65.92 15.10 65.58 16.38 Q 65.23 17.66 64.44 19.37 Q 63.64 21.08 63.01 22.73 Q 62.38 24.39 61.92 25.98 Q 61.47 27.58 61.19 29.12 Q 60.90 30.66 60.78 32.14 Q 60.67 33.62 60.90 35.05 Q 61.13 36.47 61.70 37.84 Q 62.27 39.21 63.18 40.52 Q 64.09 41.83 65.34 43.09 Q 66.60 44.34 67.79 45.28 Q 68.99 46.22 70.13 46.84 Q 71.27 47.47 72.35 47.78 Q 73.44 48.10 74.47 48.10 Q 75.49 48.10 76.43 47.95 Q 77.37 47.81 78.22 47.53 Q 79.08 47.24 79.85 46.81 Q 80.62 46.39 81.31 45.82 Q 81.99 45.25 82.67 43.91 Q 83.36 42.57 84.05 40.46 Q 84.73 38.20 85.41 34.72 Q 86.09 30.80 86.78 25.76 Q 87.46 20.53 88.27 16.35 Q 89.23 12.24 90.28 9.53 Q 91.30 7.25 92.23 6.68 Q 92.97 6.72 93.54 8.60 Q 94.01 11.05 94.55 13.78 Q 95.27 16.77 96.24 19.51 Q 97.21 21.74 98.26 22.87 Q 99.32 23.13 100.46 23.02 Q 101.60 22.91 102.62 22.01 Q 103.65 20.13 104.56 17.59 Q 105.40 14.82 105.94 12.16 Q 106.40 9.81 106.83 7.84 Q 107.36 6.31 108.00 6.30 Q 108.80 6.76 109.65 8.65 Q 110.54 10.85 111.37 14.28 Q 112.14 17.84 112.77 22.42 Q 113.34 26.95 113.97 30.94 Q 114.59 34.64 115.28 37.57 Q 115.96 40.01 116.70 41.66 Q 117.44 43.31 118.24 44.45 Q 119.04 45.59 119.81 46.50 Q 120.58 47.41 121.32 48.09 Q 122.06 48.78 122.77 49.23 Q 123.48 49.69 124.16 49.92 Q 124.85 50.15 125.59 50.27 Q 126.33 50.38 127.13 50.38 Q 127.93 50.38 128.78 50.27 Q 129.64 50.15 130.55 49.92 Q 131.46 49.69 132.37 49.23 Q 133.28 48.78 134.19 48.09 Q 135.11 47.41 136.02 46.50 Q 136.93 45.59 137.84 44.45 Q 138.76 43.31 139.38 41.95 Q 140.01 40.58 140.35 38.98 Q 140.69 37.38 140.75 35.56 Q 140.81 33.74 140.58 31.69 Q 140.35 29.63 139.93 27.75 Q 139.50 25.87 138.87 24.16 Q 138.24 22.45 137.42 20.91 Q 136.59 19.37 135.56 18.01 Q 134.54 16.64 134.17 15.67 Q 133.80 14.70 134.09 14.13 Q 134.37 13.56 135.31 13.39 Q 136.25 13.22 137.84 13.45 Q 139.44 13.67 141.26 14.18 Q 143.09 14.70 145.14 15.50 Q 147.19 16.30 149.47 17.38 Q 151.75 18.46 154.26 19.83 Q 156.77 21.20 159.05 22.62 Q 161.33 24.05 163.38 25.53 Q 165.43 27.01 167.25 28.55 Q 169.08 30.09 170.68 31.69 Q 172.27 33.28 173.78 35.11 Q 175.29 36.93 176.71 38.98 Q 178.14 41.03 179.48 43.31 Q 180.82 45.59 182.07 48.10 Q 183.33 50.61 184.27 53.57 Q 185.21 56.53 185.84 59.95 Q 186.46 63.37 186.78 67.25 Q 187.09 71.12 187.09 75.46 Q 187.09 79.79 186.89 83.47 Q 186.69 87.14 186.29 90.16 Q 185.89 93.18 185.29 95.55 Q 184.69 97.91 183.89 99.62 Q 183.10 101.33 182.27 102.84 Q 181.45 104.35 180.59 105.66 Q 179.74 106.97 178.86 108.09 Q 177.97 109.20 177.06 110.11 Q 176.15 111.02 175.32 111.67 Q 174.49 112.33 173.75 112.73 Q 173.01 113.13 172.35 113.27 Q 171.70 113.41 171.13 113.30 Q 170.56 113.19 170.19 112.47 Q 169.82 111.76 169.65 110.45 Q 169.48 109.14 169.50 107.23 Q 169.53 105.32 169.76 102.81 Q 169.99 100.31 169.91 98.09 Q 169.82 95.86 169.42 93.92 Q 169.02 91.98 168.31 90.33 Q 167.60 88.68 166.57 87.31 Q 165.54 85.94 164.55 84.94 Q 163.55 83.95 162.58 83.32 Q 161.61 82.69 160.67 82.44 Q 159.73 82.18 158.82 82.30 Q 157.91 82.41 157.02 82.66 Q 156.14 82.92 155.28 83.32 Q 154.43 83.72 153.61 84.26 Q 152.78 84.80 151.98 85.48 Q 151.18 86.17 150.27 87.34 Q 149.36 88.51 148.34 90.16 Q 147.31 91.81 146.17 93.95 Q 145.03 96.09 143.78 98.71 Q 142.52 101.33 141.26 102.81 Q 140.01 104.30 138.75 104.64 Q 137.50 104.98 136.25 104.18 Q 134.99 103.38 133.74 101.44 Q 132.49 99.51 131.35 98.06 Q 130.21 96.60 129.19 95.63 Q 128.16 94.66 127.25 94.17 Q 126.33 93.69 125.53 93.69 Q 124.74 93.69 123.77 94.17 Q 122.80 94.66 121.66 95.63 Q 120.52 96.60 119.21 98.06 Q 117.90 99.51 116.42 101.44 Q 114.93 102.78 113.59 102.87 Q 112.20 102.03 110.62 101.99 Q 108.94 102.75 107.71 105.21 Q 106.83 108.84 106.27 113.61 Q 105.73 118.95 105.08 123.50 Q 104.27 128.03 103.53 131.26 Q 102.79 134.10 102.14 135.54 Q 101.48 136.55 100.91 136.55 Q 100.34 136.55 99.69 135.73 Q 99.03 134.90 98.29 133.20 Q 97.55 131.02 96.72 127.34 Q 95.90 123.18 95.01 117.69 Q 94.34 112.22 93.74 107.26 Q 93.06 103.16 91.93 100.53 Q 90.44 99.24 88.67 99.60 Q 87.23 100.42 85.87 101.39 Q 84.50 100.94 83.22 99.56 Q 81.93 98.14 80.74 97.12 Q 79.54 96.09 78.43 95.46 Q 77.32 94.83 76.29 94.60 Q 75.26 94.38 74.23 94.66 Q 73.21 94.95 72.19 95.75 Q 71.16 96.54 70.13 97.86 Q 69.11 99.17 68.09 100.99 Q 67.06 102.81 65.92 103.56 Q 64.78 104.30 63.53 103.95 Q 62.27 103.61 60.90 102.19 Q 59.53 100.76 58.05 98.25 Q 56.57 95.75 55.06 93.58 Q 53.55 91.41 52.01 89.59 Q 50.47 87.77 48.91 86.28 Q 47.34 84.80 45.75 83.66 Q 44.15 82.52 42.72 81.84 Q 41.30 81.16 40.05 80.93 Q 38.79 80.70 37.70 80.93 Q 36.62 81.16 35.71 81.84 Q 34.80 82.52 34.03 83.23 Q 33.26 83.95 32.63 84.69 Q 32.01 85.43 31.52 86.20 Q 31.04 86.97 30.70 87.77 Q 30.35 88.56 30.09 89.53 Q 29.84 90.50 29.67 91.64 Q 29.50 92.78 29.41 94.09 Q 29.33 95.40 29.33 96.89 Q 29.33 98.37 29.50 99.85 Q 29.67 101.33 30.01 102.81 Q 30.35 104.30 30.87 105.78 Q 31.38 107.26 32.06 108.74 Q 32.75 110.22 33.14 111.39 Q 33.54 112.56 33.66 113.41 Q 33.77 114.27 33.60 114.81 Q 33.43 115.35 32.98 115.58 Q 32.52 115.81 31.84 115.64 Q 31.15 115.47 30.24 114.90 Q 29.33 114.33 28.19 113.36 Q 27.05 112.39 25.68 111.02 Q 24.31 109.65 23.05 108.17 Q 21.80 106.69 20.66 105.09 Q 19.52 103.50 18.49 101.79 Q 17.47 100.08 16.56 98.25 Q 15.65 96.43 14.96 94.03 Q 14.28 91.64 13.82 88.68 Q 13.37 85.72 13.14 82.19 Q 12.91 78.65 12.91 74.55 Q 12.91 70.44 13.08 66.94 Q 13.25 63.43 13.59 60.52 Q 13.94 57.62 14.45 55.31 Q 14.96 53.00 15.64 51.29 Q 16.33 49.58 17.35 47.70 Q 18.38 45.82 19.75 43.77 Q 21.12 41.72 22.83 39.50 Q 24.54 37.27 26.59 34.88 Q 28.64 32.48 30.92 30.31 Q 33.20 28.15 35.71 26.21 Q 38.22 24.27 40.95 22.56 Q 43.69 20.85 46.66 19.37 Q 49.62 17.89 51.87 16.75 Q 54.12 15.61 55.66 14.81 Q 57.20 14.02 58.03 13.56 Q 58.85 13.10 58.97 12.99 Q 59.08 12.88 59.42 12.79 Q 59.76 12.70 60.33 12.64 Q 60.90 12.59 61.70 12.56";

    static mount() {
      var hero = document.querySelector("[data-nd-mascot='hero']");
      if (hero) {
        this.fill(hero, "hero");
        return;
      }
      var page = document.body && document.body.getAttribute("data-page");
      if (page && page !== "home") this.mountCompanion();
    }

    static mountCompanion() {
      if (document.querySelector("[data-nd-mascot='corner']")) return;
      var host = document.createElement("div");
      host.className = "nd-mascot nd-mascot--corner";
      host.setAttribute("data-nd-mascot", "corner");
      host.setAttribute("aria-hidden", "true");
      document.body.appendChild(host);
      this.fill(host, "corner");
    }

    static fill(host, variant) {
      host.setAttribute("aria-hidden", "true");
      host.innerHTML = this.svg(variant);
      this.bind(host, variant);
    }

    static svg(variant) {
      var id = "ndm-" + variant;
      var d = this.PATH;
      return (
        '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" focusable="false">' +
          "<defs>" +
            '<radialGradient id="' + id + '-fill" cx="36%" cy="30%" r="72%">' +
              '<stop offset="0%" stop-color="#ffffff"/>' +
              '<stop offset="40%" stop-color="#f6f7f8"/>' +
              '<stop offset="74%" stop-color="#e4e6eb"/>' +
              '<stop offset="100%" stop-color="#c5c9d1"/>' +
            "</radialGradient>" +
            '<filter id="' + id + '-soft" x="-28%" y="-28%" width="156%" height="156%" color-interpolation-filters="sRGB">' +
              '<feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="blur"/>' +
              '<feOffset in="blur" dy="3.5" result="off"/>' +
              '<feFlood flood-color="#ffffff" flood-opacity="0.2" result="glowColour"/>' +
              '<feComposite in="glowColour" in2="off" operator="in" result="glow"/>' +
              '<feOffset in="SourceAlpha" dx="0" dy="1.8" result="innerOff"/>' +
              '<feGaussianBlur in="innerOff" stdDeviation="2.4" result="innerBlur"/>' +
              '<feComposite in="innerBlur" in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="innerCut"/>' +
              '<feColorMatrix in="innerCut" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.44  0 0 0 0 0.5  0 0 0 0.4 0" result="inner"/>' +
              "<feMerge>" +
                '<feMergeNode in="glow"/>' +
                '<feMergeNode in="SourceGraphic"/>' +
                '<feMergeNode in="inner"/>' +
              "</feMerge>" +
            "</filter>" +
            '<clipPath id="' + id + '-clip"><path d="' + d + '"/></clipPath>' +
          "</defs>" +
          '<g class="nd-mascot-body">' +
            '<path class="nd-mascot-shape" d="' + d + '" fill="url(#' + id + '-fill)" filter="url(#' + id + '-soft)"/>' +
            '<ellipse cx="74" cy="50" rx="46" ry="28" fill="#ffffff" opacity="0.32" clip-path="url(#' + id + '-clip)"/>' +
            '<g class="nd-mascot-eye-track">' +
              '<g class="nd-mascot-eye-blink">' +
                '<rect class="nd-mascot-eye" x="89.5" y="56.3" width="7.3" height="18.2" rx="3.65"/>' +
                '<rect class="nd-mascot-eye" x="109.6" y="56.3" width="7.3" height="18.2" rx="3.65"/>' +
              "</g>" +
            "</g>" +
          "</g>" +
        "</svg>"
      );
    }

    static prefersReduced() {
      return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    static pointerXY(event) {
      if (event.touches && event.touches.length) {
        return { x: event.touches[0].clientX, y: event.touches[0].clientY };
      }
      if (event.changedTouches && event.changedTouches.length) {
        return { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
      }
      return { x: event.clientX, y: event.clientY };
    }

    static aimFromPointer(state, x, y) {
      var box = state.host.getBoundingClientRect();
      var cx = box.left + box.width / 2;
      var cy = box.top + box.height / 2;
      var nx = (x - cx) / Math.max(140, box.width * 1.8);
      var ny = (y - cy) / Math.max(140, box.height * 1.8);
      var mag = Math.sqrt(nx * nx + ny * ny);
      if (mag > 1) {
        nx /= mag;
        ny /= mag;
      }
      state.targetX = nx;
      state.targetY = ny;
      state.pointerOn = true;
    }

    static attachPointer(state) {
      var self = this;
      var onMove = function (event) {
        if (state.reduced) return;
        var p = self.pointerXY(event);
        self.aimFromPointer(state, p.x, p.y);
      };
      var onLeave = function () {
        state.pointerOn = false;
        state.targetX = 0;
        state.targetY = 0;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("mousemove", onMove, { passive: true });
      window.addEventListener("touchmove", onMove, { passive: true });
      window.addEventListener("touchend", onLeave, { passive: true });
      window.addEventListener("blur", onLeave);
      document.addEventListener("mouseleave", onLeave);
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    static queueBlink(state, now) {
      var wait = state.reduced ? 5000 + Math.random() * 3000 : 3000 + Math.random() * 3000;
      state.nextBlink = now + wait;
    }

    static applyBlink(state, now) {
      if (state.blinkUntil && now < state.blinkUntil) {
        var t = (now - state.blinkAt) / 150;
        if (t < 0.5) state.blinkS = 1 - 0.86 * (t / 0.5);
        else state.blinkS = 0.14 + 0.86 * ((t - 0.5) / 0.5);
        return;
      }
      if (state.blinkUntil && now >= state.blinkUntil) {
        state.blinkS = 1;
        state.blinkUntil = 0;
        this.queueBlink(state, now);
      }
      if (now >= state.nextBlink) {
        state.blinkAt = now;
        state.blinkUntil = now + 150;
      }
    }

    static paint(state, now) {
      this.applyBlink(state, now);
      var bob = 0;
      var sway = 0;
      var leanX = 0;
      var leanY = 0;
      var rot = 0;
      var eyeX = 0;
      var eyeY = 0;

      if (!state.reduced) {
        var ease = 0.13;
        state.curX += (state.targetX - state.curX) * ease;
        state.curY += (state.targetY - state.curY) * ease;
        var t = (now - state.born) / 1000;
        bob = Math.sin(t * 1.2) * 3.4;
        sway = Math.sin(t * 0.85 + 0.4) * 2.4;
        leanX = state.curX * 7;
        leanY = state.curY * 5;
        rot = state.curX * 8 + sway;
        var eyeMax = state.variant === "corner" ? 2.4 : 5.8;
        eyeX = state.curX * eyeMax;
        eyeY = state.curY * eyeMax;
      } else {
        state.curX = 0;
        state.curY = 0;
      }

      state.body.setAttribute(
        "transform",
        "translate(" + leanX.toFixed(3) + " " + (leanY + bob).toFixed(3) + ") rotate(" + rot.toFixed(3) + " 100 75)"
      );
      state.eyeTrack.setAttribute(
        "transform",
        "translate(" + eyeX.toFixed(3) + " " + eyeY.toFixed(3) + ")"
      );
      state.eyeBlink.style.transform = "scaleY(" + state.blinkS.toFixed(3) + ")";
    }

    static loop(state) {
      var self = this;
      var tick = function (now) {
        self.paint(state, now);
        state.raf = window.requestAnimationFrame(tick);
      };
      state.raf = window.requestAnimationFrame(tick);
    }

    static bind(host, variant) {
      var reduced = this.prefersReduced();
      var state = {
        host: host,
        variant: variant,
        body: host.querySelector(".nd-mascot-body"),
        eyeTrack: host.querySelector(".nd-mascot-eye-track"),
        eyeBlink: host.querySelector(".nd-mascot-eye-blink"),
        reduced: reduced,
        pointerOn: false,
        targetX: 0,
        targetY: 0,
        curX: 0,
        curY: 0,
        blinkS: 1,
        blinkAt: 0,
        blinkUntil: 0,
        nextBlink: 0,
        born: performance.now(),
        raf: 0
      };
      this.queueBlink(state, state.born);
      this.attachPointer(state);
      this.loop(state);

      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onChange = function () {
        state.reduced = mq.matches;
        if (state.reduced) {
          state.pointerOn = false;
          state.targetX = 0;
          state.targetY = 0;
          state.curX = 0;
          state.curY = 0;
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      NightDeskMascot.mount();
    });
  } else {
    NightDeskMascot.mount();
  }
})();
