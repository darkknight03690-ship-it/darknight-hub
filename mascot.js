/* Night Desk bat mascot — header mark, pointer tracking, reactions. Vanilla JS. */
(function () {
  "use strict";

  var FILL = "#53C87A";
  var EYE = "#171717";
  var REACTIONS = ["happy", "heart", "sparkle"];
  var REACT_MS = { happy: 720, heart: 820, sparkle: 680 };
  var IDLE_KINDS = ["look", "tilt", "yawn"];
  var ORIGIN_X = 24;
  var ORIGIN_Y = 27;

  class NightDeskMascot {
    static bodyMarkup() {
      return (
        '<g class="nd-mascot-wing-l">' +
          '<path fill="' + FILL + '" d="M14 27 C8.5 24.5, 4.2 26, 4 29.4 C3.8 31.6, 6.4 33, 9.4 31.2 C7.6 34.4, 8.8 38, 13.4 35.2 C15.6 32.4, 16 29.2, 14 27 Z"/>' +
        "</g>" +
        '<g class="nd-mascot-wing-r">' +
          '<path fill="' + FILL + '" d="M34 27 C39.5 24.5, 43.8 26, 44 29.4 C44.2 31.6, 41.6 33, 38.6 31.2 C40.4 34.4, 39.2 38, 34.6 35.2 C32.4 32.4, 32 29.2, 34 27 Z"/>' +
        "</g>" +
        '<path fill="' + FILL + '" d="M15.2 16.6 Q14.4 6.2 21.6 13.2 Q18.4 17 15.2 16.6 Z"/>' +
        '<path fill="' + FILL + '" d="M32.8 16.6 Q33.6 6.2 26.4 13.2 Q29.6 17 32.8 16.6 Z"/>' +
        '<ellipse cx="24" cy="27.2" rx="13.6" ry="13.2" fill="' + FILL + '"/>' +
        '<ellipse cx="13.8" cy="30.6" rx="2.3" ry="1.25" fill="#FF8AA8" opacity="0.7"/>' +
        '<ellipse cx="34.2" cy="30.6" rx="2.3" ry="1.25" fill="#FF8AA8" opacity="0.7"/>' +
        '<g class="nd-mascot-eye-track">' +
          '<g class="nd-mascot-eye-blink">' +
            '<circle class="nd-mascot-eye" cx="18.4" cy="25.6" r="4.4" fill="' + EYE + '"/>' +
            '<circle class="nd-mascot-eye" cx="29.6" cy="25.6" r="4.4" fill="' + EYE + '"/>' +
            '<circle cx="20.2" cy="23.9" r="1.35" fill="#F4F4F4"/>' +
            '<circle cx="31.4" cy="23.9" r="1.35" fill="#F4F4F4"/>' +
          "</g>" +
          '<path class="nd-mascot-smile" d="M21.6 31.2 Q24 33.4 26.4 31.2" fill="none" stroke="' + EYE + '" stroke-width="1.55" stroke-linecap="round"/>' +
          '<g class="nd-mascot-eyes-happy" opacity="0">' +
            '<path d="M14.6 26.4 Q18.4 22.4 22.2 26.4" fill="none" stroke="' + EYE + '" stroke-width="2.2" stroke-linecap="round"/>' +
            '<path d="M25.8 26.4 Q29.6 22.4 33.4 26.4" fill="none" stroke="' + EYE + '" stroke-width="2.2" stroke-linecap="round"/>' +
          "</g>" +
        "</g>" +
        '<g class="nd-mascot-heart" opacity="0">' +
          '<path d="M36.6 6.2 C36.6 4.6 38 3.6 39.2 4.8 C40.4 3.6 41.8 4.6 41.8 6.2 C41.8 9.2 39.2 11.6 39.2 11.6 C39.2 11.6 36.6 9.2 36.6 6.2Z" fill="#FF6B8A"/>' +
        "</g>" +
        '<g class="nd-mascot-sparkle" opacity="0">' +
          '<path d="M6.2 10.4 L7.15 13.45 L10.2 14.4 L7.15 15.35 L6.2 18.4 L5.25 15.35 L2.2 14.4 L5.25 13.45Z" fill="#FFF6A3"/>' +
          '<path d="M40.8 16.2 L41.4 18.1 L43.3 18.7 L41.4 19.3 L40.8 21.2 L40.2 19.3 L38.3 18.7 L40.2 18.1Z" fill="#FFF6A3"/>' +
        "</g>" +
        '<g class="nd-mascot-sleepy" opacity="0">' +
          '<path d="M14.6 26 Q18.4 29.2 22.2 26" fill="none" stroke="' + EYE + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path d="M25.8 26 Q29.6 29.2 33.4 26" fill="none" stroke="' + EYE + '" stroke-width="2.2" stroke-linecap="round"/>' +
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

    static attachPlay(state) {
      var self = this;
      var hit = state.host.closest(".tile") || state.host;
      hit.addEventListener("pointerenter", function () {
        state.hoverOn = true;
      });
      hit.addEventListener("pointerleave", function () {
        state.hoverOn = false;
      });
      hit.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        self.startReaction(state, performance.now());
      });
    }

    static startReaction(state, now) {
      var kind = REACTIONS[state.reactI % REACTIONS.length];
      state.reactI += 1;
      state.reactKind = kind;
      state.reactAt = now;
      state.reactUntil = now + REACT_MS[kind];
      state.idleKind = "";
      state.idleUntil = 0;
      this.queueIdle(state, now + 1800);
    }

    static queueBlink(state, now) {
      var wait = state.reduced ? 5000 + Math.random() * 3000 : 2800 + Math.random() * 3200;
      state.nextBlink = now + wait;
    }

    static queueIdle(state, now) {
      state.nextIdle = now + 5200 + Math.random() * 5200;
    }

    static applyBlink(state, now) {
      if (state.reactKind === "happy" && now < state.reactUntil) {
        state.blinkS = 1;
        return;
      }
      if (state.idleKind === "yawn" && now < state.idleUntil) {
        var yt = (now - state.idleAt) / Math.max(1, state.idleUntil - state.idleAt);
        if (yt < 0.22) state.blinkS = 1 - 0.86 * (yt / 0.22);
        else if (yt < 0.62) state.blinkS = 0.14;
        else state.blinkS = 0.14 + 0.86 * ((yt - 0.62) / 0.38);
        return;
      }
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

    static applyIdle(state, now) {
      if (state.reduced) {
        state.idleKind = "";
        state.idleLookX = 0;
        state.idleLookY = 0;
        state.idleTilt = 0;
        return;
      }
      if (state.reactUntil && now < state.reactUntil) return;
      if (state.hoverOn) {
        if (state.idleKind) {
          state.idleKind = "";
          state.idleUntil = 0;
          state.idleLookX = 0;
          state.idleLookY = 0;
          state.idleTilt = 0;
        }
        return;
      }
      if (state.idleUntil && now >= state.idleUntil) {
        state.idleKind = "";
        state.idleUntil = 0;
        state.idleLookX = 0;
        state.idleLookY = 0;
        state.idleTilt = 0;
        this.queueIdle(state, now);
      }
      if (!state.idleKind && now >= state.nextIdle) {
        state.idleKind = IDLE_KINDS[Math.floor(Math.random() * IDLE_KINDS.length)];
        state.idleAt = now;
        state.idleUntil = now + (state.idleKind === "yawn" ? 900 : 1500);
      }
      if (!state.idleKind) {
        state.idleLookX = 0;
        state.idleLookY = 0;
        state.idleTilt = 0;
        return;
      }
      var p = (now - state.idleAt) / Math.max(1, state.idleUntil - state.idleAt);
      if (state.idleKind === "look") {
        var wave = Math.sin(p * Math.PI * 2);
        state.idleLookX = wave * 0.85;
        state.idleLookY = Math.sin(p * Math.PI) * 0.25;
        state.idleTilt = wave * 6;
      } else if (state.idleKind === "tilt") {
        var lift = Math.sin(p * Math.PI);
        state.idleLookX = lift * 0.35;
        state.idleLookY = -lift * 0.2;
        state.idleTilt = lift * 16;
      } else {
        state.idleLookX = 0;
        state.idleLookY = 0.15;
        state.idleTilt = -4;
      }
    }

    static reactionPose(state, now) {
      var pose = { sx: 1, sy: 1, bob: 0, rot: 0, happy: 0, heart: 0, heartY: 0, sparkle: 0 };
      if (!state.reactKind || now >= state.reactUntil) {
        state.reactKind = "";
        return pose;
      }
      var dur = REACT_MS[state.reactKind] || 700;
      var t = Math.max(0, Math.min(1, (now - state.reactAt) / dur));
      var bounce = Math.sin(t * Math.PI);
      var squash = Math.sin(t * Math.PI * 2);
      if (state.reduced) {
        pose.happy = state.reactKind === "happy" ? 1 : 0;
        pose.heart = state.reactKind === "heart" ? 1 - t : 0;
        pose.sparkle = state.reactKind === "sparkle" ? 1 - t : 0;
        return pose;
      }
      pose.sx = 1 + squash * 0.16;
      pose.sy = 1 - squash * 0.18;
      pose.bob = -bounce * 2.4;
      pose.rot = Math.sin(t * Math.PI * 3) * 7;
      if (state.reactKind === "happy") {
        pose.happy = t < 0.82 ? 1 : 1 - (t - 0.82) / 0.18;
        pose.sparkle = bounce;
      } else if (state.reactKind === "heart") {
        pose.heart = bounce;
        pose.heartY = -t * 14;
        pose.happy = t > 0.12 && t < 0.78 ? 1 : 0;
        pose.sx = 1 + squash * 0.12;
        pose.sy = 1 - squash * 0.14;
      } else {
        pose.sparkle = bounce;
        pose.rot = Math.sin(t * Math.PI * 5) * 11;
        pose.sx = 1 + Math.sin(t * Math.PI * 4) * 0.1;
        pose.sy = 1 - Math.sin(t * Math.PI * 4) * 0.1;
      }
      return pose;
    }

    static paint(state, now) {
      this.applyIdle(state, now);
      this.applyBlink(state, now);

      var bob = 0;
      var leanX = 0;
      var leanY = 0;
      var rot = 0;
      var breath = 1;
      var eyeX = 0;
      var eyeY = 0;
      var hover = state.hover;

      if (!state.reduced) {
        var ease = 0.14;
        state.curX += (state.targetX - state.curX) * ease;
        state.curY += (state.targetY - state.curY) * ease;
        state.hover += ((state.hoverOn ? 1 : 0) - state.hover) * 0.2;
        hover = state.hover;
        var t = (now - state.born) / 1000;
        bob = Math.sin(t * 1.35) * 0.7 - hover * 1.3;
        breath = 1 + Math.sin(t * 1.55) * 0.028;
        leanX = state.curX * 2.2;
        leanY = state.curY * 1.8;
        rot = state.curX * 10 + Math.sin(t * 16) * 3.4 * hover + state.idleTilt;
        eyeX = (state.curX + state.idleLookX) * 4.6;
        eyeY = (state.curY + state.idleLookY) * 4.0;
      } else {
        state.curX = 0;
        state.curY = 0;
        state.hover = 0;
        hover = 0;
      }

      var pose = this.reactionPose(state, now);
      var sx = pose.sx * (1 + hover * 0.1);
      var sy = pose.sy * breath * (1 + hover * 0.1);
      bob += pose.bob;
      rot += pose.rot;

      state.body.setAttribute(
        "transform",
        "translate(" +
          (ORIGIN_X + leanX).toFixed(3) +
          " " +
          (ORIGIN_Y + leanY + bob).toFixed(3) +
          ") rotate(" +
          rot.toFixed(3) +
          ") scale(" +
          sx.toFixed(4) +
          " " +
          sy.toFixed(4) +
          ") translate(-" +
          ORIGIN_X +
          " -" +
          ORIGIN_Y +
          ")"
      );
      state.eyeTrack.setAttribute(
        "transform",
        "translate(" + eyeX.toFixed(3) + " " + eyeY.toFixed(3) + ")"
      );
      state.eyeBlink.style.transform = "scaleY(" + state.blinkS.toFixed(3) + ")";
      state.eyeBlink.setAttribute("opacity", pose.happy > 0.4 ? "0" : "1");
      state.eyesHappy.setAttribute("opacity", Math.max(0, Math.min(1, pose.happy)).toFixed(3));
      state.heart.setAttribute("opacity", Math.max(0, Math.min(1, pose.heart)).toFixed(3));
      state.heart.setAttribute("transform", "translate(0 " + pose.heartY.toFixed(3) + ")");
      state.sparkle.setAttribute("opacity", Math.max(0, Math.min(1, pose.sparkle)).toFixed(3));
      if (state.smile) {
        state.smile.setAttribute("opacity", (state.sleepy || 0) > 0.45 ? "0" : "1");
      }
      var flap = 0;
      if (!state.reduced && state.reactKind && now < state.reactUntil) {
        var flapDur = REACT_MS[state.reactKind] || 700;
        var flapT = Math.max(0, Math.min(1, (now - state.reactAt) / flapDur));
        flap = Math.sin(flapT * Math.PI * 4) * 16;
      }
      if (state.wingL) {
        state.wingL.setAttribute("transform", "rotate(" + (-flap).toFixed(2) + " 14 28)");
      }
      if (state.wingR) {
        state.wingR.setAttribute("transform", "rotate(" + flap.toFixed(2) + " 34 28)");
      }
      if (state.sleepyEl) {
        var sleep = state.sleepy || 0;
        state.sleepyEl.setAttribute("opacity", sleep.toFixed(3));
        if (sleep > 0.45) {
          state.eyeBlink.setAttribute("opacity", "0");
          state.eyesHappy.setAttribute("opacity", "0");
        }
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
        smile: host.querySelector(".nd-mascot-smile"),
        wingL: host.querySelector(".nd-mascot-wing-l"),
        wingR: host.querySelector(".nd-mascot-wing-r"),
        eyesHappy: host.querySelector(".nd-mascot-eyes-happy"),
        heart: host.querySelector(".nd-mascot-heart"),
        sparkle: host.querySelector(".nd-mascot-sparkle"),
        sleepyEl: host.querySelector(".nd-mascot-sleepy"),
        sleepy: 0,
        reduced: reduced,
        pointerOn: false,
        hoverOn: false,
        hover: 0,
        targetX: 0,
        targetY: 0,
        curX: 0,
        curY: 0,
        blinkS: 1,
        blinkAt: 0,
        blinkUntil: 0,
        nextBlink: 0,
        reactI: 0,
        reactKind: "",
        reactAt: 0,
        reactUntil: 0,
        idleKind: "",
        idleAt: 0,
        idleUntil: 0,
        nextIdle: 0,
        idleLookX: 0,
        idleLookY: 0,
        idleTilt: 0,
        born: performance.now(),
        raf: 0
      };
      this.queueBlink(state, state.born);
      this.queueIdle(state, state.born);
      host._nd = state;
      this.attachPointer(state);
      this.attachPlay(state);
      this.loop(state);

      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onChange = function () {
        state.reduced = mq.matches;
        if (state.reduced) {
          state.pointerOn = false;
          state.hoverOn = false;
          state.hover = 0;
          state.targetX = 0;
          state.targetY = 0;
          state.curX = 0;
          state.curY = 0;
          state.idleKind = "";
          state.idleLookX = 0;
          state.idleLookY = 0;
          state.idleTilt = 0;
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  NightDeskMascot.guide = function () {
    if (!document.body || !document.body.classList.contains("lp")) return;
    if (this.prefersReduced()) return;
    try {
      if (window.sessionStorage && sessionStorage.getItem("nd-buddy-home") === "1") return;
    } catch (err) { return; }

    var self = this;
    var tile = document.querySelector(".nav .nd-mascot--brand");
    if (!tile) return;

    var wrap = document.createElement("div");
    wrap.className = "nd-buddy";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML =
      '<button type="button" class="nd-buddy-x" tabindex="-1" aria-hidden="true" title="Send home">×</button>' +
      '<span class="nd-buddy-bubble"></span>' +
      '<span class="nd-buddy-lantern"></span>' +
      '<span class="nd-mascot nd-mascot--brand" data-nd-mascot="buddy"></span>';
    document.body.appendChild(wrap);
    var host = wrap.querySelector("[data-nd-mascot='buddy']");
    this.fill(host);
    var state = host._nd;
    var bubble = wrap.querySelector(".nd-buddy-bubble");
    var homeBtn = wrap.querySelector(".nd-buddy-x");
    var said = {};
    var out = false;
    var dismissed = false;
    var x = 0, y = 0, vx = 0, vy = 0, sc = 0.5, vsc = 0;
    var sx = 1, sy = 1;
    var lastY = window.scrollY;
    var lastT = performance.now();
    var scrollV = 0;
    var settle = 0;
    var mood = "";
    var lastMood = "";
    var active = null;
    var bubbleUntil = 0;
    var hopUntil = 0;

    function tileRect() {
      return tile.getBoundingClientRect();
    }
    function size() {
      return window.innerWidth < 640 ? 44 : 68;
    }
    function homePos() {
      var r = tileRect();
      var s = size();
      return { x: r.left + (r.width - s) / 2, y: r.top + (r.height - s) / 2, scale: r.width / s };
    }
    function dockH() {
      var dock = document.querySelector(".dock");
      if (!dock) return 0;
      var cs = window.getComputedStyle(dock);
      if (cs.display === "none" || cs.position !== "fixed") return 0;
      return dock.getBoundingClientRect().height || 0;
    }
    function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
    function spring(cur, vel, target, dt, k, c) {
      var acc = (target - cur) * k - vel * c;
      vel += acc * dt;
      cur += vel * dt;
      return { cur: cur, vel: vel };
    }
    function speak(id, text) {
      if (said[id] || !text) return;
      said[id] = true;
      bubble.textContent = text;
      bubble.classList.add("is-on");
      bubbleUntil = performance.now() + 2400;
    }
    function setMood(next, lineId, line) {
      mood = next;
      if (state) {
        state.sleepy = next === "sleepy" ? 1 : 0;
      }
      wrap.classList.toggle("is-lantern", next === "lantern");
      wrap.classList.toggle("is-dawn", next === "dawn" || next === "nudge");
      wrap.classList.toggle("is-worry", next === "worry");
      if (next !== lastMood) {
        if (next === "heart" && state) self.startReaction(state, performance.now());
        if (next === "dawn" && state) {
          state.reactKind = "happy";
          state.reactAt = performance.now();
          state.reactUntil = state.reactAt + 720;
        }
        if (line) speak(lineId, line);
        lastMood = next;
      }
    }
    function targetPos() {
      var s = size();
      var pad = 16;
      var dh = dockH();
      var navH = 72;
      var mobile = window.innerWidth < 640;
      var wraps = document.querySelectorAll(".lp .wrap");
      var wrapR = window.innerWidth - pad;
      if (wraps.length) wrapR = wraps[0].getBoundingClientRect().right;
      var tx, ty;
      if (mobile) {
        tx = window.innerWidth - pad - s;
        ty = window.innerHeight - dh - pad - s;
      } else {
        if (window.innerWidth - wrapR >= s + pad) {
          tx = wrapR + Math.max(8, (window.innerWidth - wrapR - s) / 2);
        } else {
          tx = window.innerWidth - pad - s;
        }
        ty = window.innerHeight - pad - s;
        if (active) {
          var r = active.getBoundingClientRect();
          var mid = r.top + Math.min(Math.max(r.height, 80), window.innerHeight * 0.5) * 0.4;
          ty = clamp(mid - s / 2, navH + pad, window.innerHeight - pad - s);
        }
      }
      return { x: tx, y: ty, scale: 1 };
    }
    function goHomeSession() {
      try { sessionStorage.setItem("nd-buddy-home", "1"); } catch (e) {}
      dismissed = true;
      out = false;
      hopUntil = performance.now() + 520;
      wrap.classList.remove("is-lantern", "is-dawn", "is-worry");
      bubble.classList.remove("is-on");
    }
    function readActive() {
      var mid = window.innerHeight * 0.42;
      var nodes = document.querySelectorAll(".scene, #struggle, #turn, #glory, #together, #open, #join");
      var best = null, bestD = 1e9;
      for (var i = 0; i < nodes.length; i++) {
        var r = nodes[i].getBoundingClientRect();
        if (r.bottom < 80 || r.top > window.innerHeight - 40) continue;
        if (r.top <= mid && r.bottom >= mid) {
          best = nodes[i];
          bestD = 0;
          continue;
        }
        if (bestD === 0) continue;
        var d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < bestD) { bestD = d; best = nodes[i]; }
      }
      active = best;
      if (!out) { setMood(""); return; }
      if (!best) { setMood("idle"); return; }
      var id = best.id;
      var t = best.getAttribute("data-t");
      if (t === "21:30") setMood("night", "n2130", "start again");
      else if (t === "23:45") setMood("night", "n2345", "page one");
      else if (t === "02:00") setMood("sleepy", "n0200", "2 am again?");
      else if (t === "05:10") setMood("stretch", "n0510", "before landing");
      else if (id === "struggle") setMood("worry", "struggle", "blank page");
      else if (id === "turn") setMood("heart", "turn", "someone solved this!");
      else if (id === "glory") setMood("dawn", "glory", "morning comes");
      else if (id === "together") setMood("lantern", "together", "share the light");
      else if (id === "open") setMood("peek", "open", "open the code");
      else if (id === "join") setMood("nudge", "join", "join the desk");
      else setMood("idle");
    }

    wrap.addEventListener("dblclick", function (event) {
      event.preventDefault();
      event.stopPropagation();
      goHomeSession();
    });
    homeBtn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      goHomeSession();
    });

    var io = new IntersectionObserver(function () { readActive(); }, { threshold: [0.15, 0.4, 0.6] });
    document.querySelectorAll(".scene, #struggle, #turn, #glory, #together, #open, #join").forEach(function (el) { io.observe(el); });

    var start = homePos();
    x = start.x; y = start.y; sc = start.scale;
    wrap.classList.add("is-home");

    function tick(now) {
      var dt = Math.min(0.033, (now - lastT) / 1000) || 0.016;
      lastT = now;
      var dy = window.scrollY - lastY;
      lastY = window.scrollY;
      scrollV += (dy / Math.max(dt, 0.008) - scrollV) * 0.25;

      var hero = document.querySelector(".lp-hero");
      var heroBottom = hero ? hero.getBoundingClientRect().bottom : 120;
      var wantOut = !dismissed && heroBottom < 200;
      if (wantOut !== out) {
        out = wantOut;
        hopUntil = now + 480;
        if (out) {
          wrap.classList.remove("is-home");
          var from = homePos();
          x = from.x; y = from.y; sc = from.scale;
          vy = -420;
          vx = 90;
        }
      }

      wrap.classList.toggle("is-out", out);

      var dest = out ? targetPos() : homePos();
      var k = 140, c = 18;
      var a = spring(x, vx, dest.x, dt, k, c); x = a.cur; vx = a.vel;
      var b = spring(y, vy, dest.y, dt, k, c); y = b.cur; vy = b.vel;
      var d = spring(sc, vsc, dest.scale, dt, 160, 20); sc = d.cur; vsc = d.vel;

      var stretch = clamp(scrollV / 1400, -0.22, 0.22);
      if (Math.abs(scrollV) < 40) {
        settle += dt;
        var wob = Math.sin(settle * 14) * Math.exp(-settle * 3.2) * 0.06;
        sx = 1 + wob;
        sy = 1 - wob;
      } else {
        settle = 0;
        sy = 1 + Math.abs(stretch);
        sx = 1 - Math.abs(stretch) * 0.7;
      }
      if (mood === "stretch") {
        var st = 0.5 + 0.5 * Math.sin(now / 220);
        sx = 1.16; sy = 0.86 + st * 0.04;
      }
      if (mood === "worry") {
        x += Math.sin(now / 70) * 1.2;
      }
      if (mood === "nudge") {
        x += Math.sin(now / 180) * 3;
      }

      if (!out && Math.hypot(x - dest.x, y - dest.y) < 3 && Math.abs(vx) < 12) {
        wrap.classList.add("is-home");
      }
      tile.classList.toggle("is-away", !wrap.classList.contains("is-home"));

      wrap.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + sc.toFixed(4) + "," + sc.toFixed(4) + ")";
      host.style.transform = "scale(" + sx.toFixed(3) + "," + sy.toFixed(3) + ")";

      var dawn = parseFloat(document.documentElement.style.getPropertyValue("--dawn") || "0") || 0;
      wrap.style.filter = (mood === "dawn" || dawn > 0.55) ? "brightness(" + (1 + dawn * 0.22).toFixed(3) + ")" : "";

      if (!out || (bubbleUntil && now > bubbleUntil)) {
        bubble.classList.remove("is-on");
        if (!out) bubbleUntil = 0;
      }

      if (state && mood === "night") {
        var rail = document.querySelector(".night-rail li.is-on");
        if (rail) {
          var rr = rail.getBoundingClientRect();
          self.aimFromPointer(state, rr.left + 16, rr.top + 12);
        }
      } else if (state && mood === "peek") {
        var gh = document.querySelector("#open .btn");
        if (gh) {
          var gb = gh.getBoundingClientRect();
          self.aimFromPointer(state, gb.left + gb.width / 2, gb.top + gb.height / 2);
        }
      } else if (state && mood === "nudge") {
        var jb = document.querySelector("#join .btn");
        if (jb) {
          var jr = jb.getBoundingClientRect();
          self.aimFromPointer(state, jr.left + jr.width / 2, jr.top + jr.height / 2);
        }
      } else if (state && !state.pointerOn && Math.abs(scrollV) > 30) {
        state.targetY = clamp(scrollV / 900, -1, 1);
        state.targetX = out ? -0.25 : 0;
      }

      readActive();
      window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
    window.addEventListener("resize", readActive, { passive: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      NightDeskMascot.mount();
      NightDeskMascot.guide();
    });
  } else {
    NightDeskMascot.mount();
    NightDeskMascot.guide();
  }
})();
