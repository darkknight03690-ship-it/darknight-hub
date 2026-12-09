/* Night Desk cloud-blob mascot — header tile, pointer tracking, idle blink. Vanilla JS. */
(function () {
  "use strict";

  var FILL = "#53C87A";
  var EYE = "#171717";

  class NightDeskMascot {
    static bodyMarkup() {
      return (
        '<circle cx="24" cy="25.8" r="14.4" fill="' + FILL + '"/>' +
        '<circle cx="13.6" cy="27.6" r="12.4" fill="' + FILL + '"/>' +
        '<circle cx="34.2" cy="24.6" r="12.2" fill="' + FILL + '"/>' +
        '<circle cx="17.6" cy="17.8" r="10.4" fill="' + FILL + '"/>' +
        '<circle cx="29.4" cy="16.8" r="10.8" fill="' + FILL + '"/>' +
        '<circle cx="24.4" cy="33.4" r="11" fill="' + FILL + '"/>' +
        '<circle cx="12.2" cy="21.6" r="8.6" fill="' + FILL + '"/>' +
        '<circle cx="36.2" cy="19.6" r="8.4" fill="' + FILL + '"/>' +
        '<circle cx="32.2" cy="31.6" r="9" fill="' + FILL + '"/>' +
        '<g class="nd-mascot-eye-track">' +
          '<g transform="rotate(-15 29.2 18.2)">' +
            '<g class="nd-mascot-eye-blink">' +
              '<rect class="nd-mascot-eye" x="22.6" y="12.4" width="5" height="11.6" rx="2.5" fill="' + EYE + '"/>' +
              '<rect class="nd-mascot-eye" x="31.4" y="12.4" width="5" height="11.6" rx="2.5" fill="' + EYE + '"/>' +
            "</g>" +
          "</g>" +
        "</g>"
      );
    }

    static mount() {
      var hosts = document.querySelectorAll("[data-nd-mascot='brand']");
      for (var i = 0; i < hosts.length; i++) this.fill(hosts[i]);
    }

    static fill(host) {
      host.classList.add("nd-mascot", "nd-mascot--brand");
      host.setAttribute("aria-hidden", "true");
      host.innerHTML = this.svg();
      this.bind(host);
    }

    static svg() {
      return (
        '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" focusable="false">' +
          '<g class="nd-mascot-body">' +
            this.bodyMarkup() +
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
      var nx = (x - cx) / Math.max(280, window.innerWidth * 0.5);
      var ny = (y - cy) / Math.max(200, window.innerHeight * 0.5);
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
      var wait = state.reduced ? 5000 + Math.random() * 3000 : 2800 + Math.random() * 3200;
      state.nextBlink = now + wait;
    }

    static applyBlink(state, now) {
      if (state.blinkUntil && now < state.blinkUntil) {
        var t = (now - state.blinkAt) / 150;
        if (t < 0.5) state.blinkS = 1 - 0.88 * (t / 0.5);
        else state.blinkS = 0.12 + 0.88 * ((t - 0.5) / 0.5);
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
      var leanX = 0;
      var leanY = 0;
      var rot = 0;
      var breath = 1;
      var eyeX = 0;
      var eyeY = 0;

      if (!state.reduced) {
        var ease = 0.14;
        state.curX += (state.targetX - state.curX) * ease;
        state.curY += (state.targetY - state.curY) * ease;
        var t = (now - state.born) / 1000;
        bob = Math.sin(t * 1.35) * 0.7;
        breath = 1 + Math.sin(t * 1.55) * 0.028;
        leanX = state.curX * 2.2;
        leanY = state.curY * 1.8;
        rot = state.curX * 10;
        eyeX = state.curX * 4.6;
        eyeY = state.curY * 4.0;
      } else {
        state.curX = 0;
        state.curY = 0;
      }

      state.body.setAttribute(
        "transform",
        "translate(" +
          (24 + leanX).toFixed(3) +
          " " +
          (25.8 + leanY + bob).toFixed(3) +
          ") rotate(" +
          rot.toFixed(3) +
          ") scale(1 " +
          breath.toFixed(4) +
          ") translate(-24 -25.8)"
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

    static bind(host) {
      var reduced = this.prefersReduced();
      var state = {
        host: host,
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
