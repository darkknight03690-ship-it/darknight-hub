/* Night Desk blob-bat mascot — header tile, pointer tracking, idle blink. Vanilla JS. */
(function () {
  "use strict";

  var FILL = "#5FBF7A";
  var EYE = "#141414";
  var BLUSH = "#E47A8A";

  class NightDeskMascot {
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
            '<path fill="' + FILL + '" d="M40.8 8.2a3.6 3.6 0 1 0 .2 6.2 4.6 4.6 0 1 1-.2-6.2z"/>' +
            '<g class="nd-mascot-wing nd-mascot-wing--l">' +
              '<ellipse cx="8.8" cy="27.4" rx="5" ry="4" fill="' + FILL + '"/>' +
              '<ellipse cx="7.4" cy="30.6" rx="3.2" ry="2.6" fill="' + FILL + '"/>' +
            "</g>" +
            '<g class="nd-mascot-wing nd-mascot-wing--r">' +
              '<ellipse cx="39.2" cy="26.6" rx="5" ry="4" fill="' + FILL + '"/>' +
              '<ellipse cx="40.6" cy="29.8" rx="3.2" ry="2.6" fill="' + FILL + '"/>' +
            "</g>" +
            '<ellipse cx="19.6" cy="13.4" rx="3.05" ry="3.7" fill="' + FILL + '"/>' +
            '<ellipse cx="26.6" cy="13.2" rx="3.05" ry="3.7" fill="' + FILL + '"/>' +
            '<ellipse cx="24" cy="27" rx="13.6" ry="12" fill="' + FILL + '"/>' +
            '<ellipse cx="14" cy="27.4" rx="8.4" ry="8" fill="' + FILL + '"/>' +
            '<ellipse cx="33.6" cy="25.6" rx="9" ry="8.6" fill="' + FILL + '"/>' +
            '<ellipse cx="19.6" cy="20.4" rx="8" ry="7.2" fill="' + FILL + '"/>' +
            '<ellipse cx="28.4" cy="32.2" rx="8.2" ry="7" fill="' + FILL + '"/>' +
            '<ellipse cx="16.8" cy="30.2" rx="2.4" ry="1.4" fill="' + BLUSH + '" opacity="0.45"/>' +
            '<ellipse cx="32.4" cy="29.2" rx="2.4" ry="1.4" fill="' + BLUSH + '" opacity="0.45"/>' +
            '<g class="nd-mascot-eye-track">' +
              '<g class="nd-mascot-eye-blink">' +
                '<rect class="nd-mascot-eye" x="23.8" y="21.5" width="3.2" height="7.4" rx="1.6" fill="' + EYE + '"/>' +
                '<rect class="nd-mascot-eye" x="29.2" y="21.2" width="3.2" height="7.4" rx="1.6" fill="' + EYE + '"/>' +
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

    static queueFlap(state, now) {
      state.nextFlap = now + 4200 + Math.random() * 4200;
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

    static applyFlap(state, now) {
      if (state.reduced) {
        state.flap = 0;
        return;
      }
      if (state.flapUntil && now < state.flapUntil) {
        var p = (now - state.flapAt) / 460;
        state.flap = Math.sin(p * Math.PI * 2) * 16;
        return;
      }
      if (state.flapUntil && now >= state.flapUntil) {
        state.flap = 0;
        state.flapUntil = 0;
        this.queueFlap(state, now);
      }
      if (now >= state.nextFlap) {
        state.flapAt = now;
        state.flapUntil = now + 460;
      }
    }

    static paint(state, now) {
      this.applyBlink(state, now);
      this.applyFlap(state, now);

      var bob = 0;
      var leanX = 0;
      var leanY = 0;
      var rot = 0;
      var breath = 1;
      var eyeX = 0;
      var eyeY = 0;
      var flap = state.flap || 0;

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
          (25.4 + leanY + bob).toFixed(3) +
          ") rotate(" +
          rot.toFixed(3) +
          ") scale(1 " +
          breath.toFixed(4) +
          ") translate(-24 -25.4)"
      );
      state.eyeTrack.setAttribute(
        "transform",
        "translate(" + eyeX.toFixed(3) + " " + eyeY.toFixed(3) + ")"
      );
      state.eyeBlink.style.transform = "scaleY(" + state.blinkS.toFixed(3) + ")";
      if (state.wingL) {
        state.wingL.setAttribute("transform", "rotate(" + (-flap).toFixed(3) + " 12.2 26.4)");
      }
      if (state.wingR) {
        state.wingR.setAttribute("transform", "rotate(" + flap.toFixed(3) + " 35.8 25.8)");
      }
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
        wingL: host.querySelector(".nd-mascot-wing--l"),
        wingR: host.querySelector(".nd-mascot-wing--r"),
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
        flap: 0,
        flapAt: 0,
        flapUntil: 0,
        nextFlap: 0,
        born: performance.now(),
        raf: 0
      };
      this.queueBlink(state, state.born);
      this.queueFlap(state, state.born);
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
          state.flap = 0;
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  NightDeskMascot.staticSvg = function () {
    return NightDeskMascot.svg();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      NightDeskMascot.mount();
    });
  } else {
    NightDeskMascot.mount();
  }
})();
