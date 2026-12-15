/* Night Desk chubby mascot — header mark, pointer tracking, reactions. Vanilla JS. */
(function () {
  "use strict";

  var FILL = "#53C87A";
  var EYE = "#171717";
  var SLIT = "#F4F4F4";
  var REACTIONS = ["happy", "heart", "sparkle"];
  var REACT_MS = { happy: 720, heart: 820, sparkle: 680 };
  var IDLE_KINDS = ["look", "tilt", "yawn"];
  var ORIGIN_X = 24;
  var ORIGIN_Y = 27;
  var SPROUT_X = 24;
  var SPROUT_Y = 12;
  var MAX_ROT = 14;
  var BASE_SCALE = 1.16;
  var NEAR_PX = 120;
  var STARTLE_MS = 700;
  var IDLE_MS = 3000;
  var TOUCH_IDLE_MS = 900;
  var EYE_RX = 2.85;
  var EYE_UP = 1.35;
  var EYE_DOWN = 2.3;

  class NightDeskMascot {
    static bodyMarkup() {
      return (
        '<g class="nd-mascot-ear-l"><path fill="' + FILL + '" d="M14.8 14.6 C13.4 7.4 21.6 8.0 19.8 14.8 Q16.8 15.2 14.8 14.6 Z"/></g>' +
        '<g class="nd-mascot-ear-r"><path fill="' + FILL + '" d="M33.2 14.6 C34.6 7.4 26.4 8.0 28.2 14.8 Q31.2 15.2 33.2 14.6 Z"/></g>' +
        '<path fill="' + FILL + '" d="M24 10.2 C35.6 10.2 43.0 16.8 43.4 27.4 C43.8 33.6 41.6 34.8 41.0 37.0 C38.2 43.2 31.4 44.8 24 44.8 C16.6 44.8 9.8 43.2 7.0 37.0 C6.4 34.8 4.2 33.6 4.6 27.4 C5.0 16.8 12.4 10.2 24 10.2 Z"/>' +
        '<g class="nd-mascot-sprout"><path fill="' + FILL + '" d="M23.4 12.0 C23.0 6.0 26.2 5.2 27.0 8.4 C26.0 7.2 24.6 8.0 24.6 12.4 Z"/></g>' +
        '<rect x="11.8" y="21.2" width="24.4" height="5.2" rx="2.6" fill="' + EYE + '"/>' +
        '<ellipse cx="19.4" cy="23.7" rx="4.2" ry="3.35" fill="' + EYE + '"/>' +
        '<ellipse cx="30.2" cy="23.7" rx="4.2" ry="3.35" fill="' + EYE + '"/>' +
        '<g class="nd-mascot-eye-track">' +
          '<g class="nd-mascot-eye-blink">' +
            '<circle class="nd-mascot-eye" cx="19.4" cy="23.05" r="1.32" fill="' + SLIT + '"/>' +
            '<circle class="nd-mascot-eye" cx="30.2" cy="23.05" r="1.32" fill="' + SLIT + '"/>' +
          "</g>" +
          '<g class="nd-mascot-eyes-happy" opacity="0">' +
            '<path d="M17.9 23.7 Q19.4 21.6 20.9 23.7" fill="none" stroke="' + SLIT + '" stroke-width="1.55" stroke-linecap="round"/>' +
            '<path d="M28.7 23.7 Q30.2 21.6 31.7 23.7" fill="none" stroke="' + SLIT + '" stroke-width="1.55" stroke-linecap="round"/>' +
          "</g>" +
        "</g>" +
        '<path class="nd-mascot-smile" d="M21.0 32.4 Q24.4 32.5 27.4 30.9" fill="none" stroke="' + EYE + '" stroke-width="2.15" stroke-linecap="round"/>' +
        '<g class="nd-mascot-heart" opacity="0">' +
          '<path d="M38.2 7.2 C38.2 5.6 39.6 4.6 40.8 5.8 C42 4.6 43.4 5.6 43.4 7.2 C43.4 10.2 40.8 12.6 40.8 12.6 C40.8 12.6 38.2 10.2 38.2 7.2Z" fill="#FF6B8A"/>' +
        "</g>" +
        '<g class="nd-mascot-sparkle" opacity="0">' +
          '<path d="M7.2 8 L8.15 11.05 L11.2 12 L8.15 12.95 L7.2 16 L6.25 12.95 L3.2 12 L6.25 11.05Z" fill="#FFF6A3"/>' +
          '<path d="M40.6 22 L41.2 23.9 L43.1 24.5 L41.2 25.1 L40.6 27 L40 25.1 L38.1 24.5 L40 23.9Z" fill="#FFF6A3"/>' +
        "</g>" +
        '<g class="nd-mascot-sleepy" opacity="0">' +
          '<path d="M17.9 22.5 Q19.4 24.6 20.9 22.5" fill="none" stroke="' + SLIT + '" stroke-width="1.55" stroke-linecap="round"/>' +
          '<path d="M28.7 22.5 Q30.2 24.6 31.7 22.5" fill="none" stroke="' + SLIT + '" stroke-width="1.55" stroke-linecap="round"/>' +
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

    static clamp(n, lo, hi) {
      return Math.max(lo, Math.min(hi, n));
    }

    static reach(v) {
      // Soft curve: small offsets still read clearly, far offsets saturate at 1.
      return (v < 0 ? -1 : 1) * Math.pow(Math.min(1, Math.abs(v)), 0.6);
    }

    static aimFromPointer(state, x, y, holdMs) {
      var box = state.host.getBoundingClientRect();
      var cx = box.left + box.width / 2;
      var cy = box.top + box.height / 2;
      var nx = this.reach((x - cx) / Math.max(260, window.innerWidth * 0.3));
      var ny = this.reach((y - cy) / Math.max(200, window.innerHeight * 0.3));
      var mag = Math.sqrt(nx * nx + ny * ny);
      if (mag > 1) {
        nx /= mag;
        ny /= mag;
      }
      state.targetX = nx;
      state.targetY = ny;
      var dx = x - cx;
      var dy = y - cy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var lock = dist > 0.001 ? Math.pow(Math.min(1, dist / 60), 0.5) / dist : 0;
      state.eyeTx = dx * lock;
      state.eyeTy = dy * lock;
      state.pointerDist = dist;
      state.pointerOn = true;
      state.followUntil = performance.now() + (holdMs || IDLE_MS);
    }

    static recentre(state) {
      state.pointerOn = false;
      state.followUntil = 0;
      state.targetX = 0;
      state.targetY = 0;
      state.eyeTx = 0;
      state.eyeTy = 0;
      state.near = false;
      state.nextIdle = performance.now() + 1200 + Math.random() * 1500;
    }

    static maybeStartle(state, now) {
      if (state.reduced) return;
      var d = state.pointerDist;
      if (d > NEAR_PX + 40) state.near = false;
      if (d < NEAR_PX && !state.near) {
        state.near = true;
        if (now - state.startleAt > 1400 && !(state.reactUntil && now < state.reactUntil)) {
          state.startleAt = now;
          state.idleKind = "";
          state.idleUntil = 0;
        }
      }
    }

    static startlePose(state, now) {
      var pose = { bob: 0, sx: 1, sy: 1, rot: 0, wide: 1 };
      if (!state.startleAt || now - state.startleAt >= STARTLE_MS) return pose;
      var t = (now - state.startleAt) / STARTLE_MS;
      var fade = 1 - t;
      pose.bob = -Math.abs(Math.sin(t * Math.PI * 2)) * 6.5 * fade;
      pose.sy = 1 + Math.cos(t * Math.PI * 4) * 0.18 * fade;
      pose.sx = 1 - Math.cos(t * Math.PI * 4) * 0.15 * fade;
      pose.rot = Math.sin(t * Math.PI * 4) * 7 * fade;
      pose.wide = 1 + Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.5;
      return pose;
    }

    static attachPointer(state) {
      var self = this;
      var onMove = function (event) {
        if (event.pointerType === "touch") return;
        var p = self.pointerXY(event);
        self.aimFromPointer(state, p.x, p.y, IDLE_MS);
        self.maybeStartle(state, performance.now());
      };
      var onTouch = function (event) {
        var p = self.pointerXY(event);
        self.aimFromPointer(state, p.x, p.y, TOUCH_IDLE_MS * 4);
        self.maybeStartle(state, performance.now());
      };
      var onTouchEnd = function () {
        state.followUntil = performance.now() + TOUCH_IDLE_MS;
      };
      var onLeave = function (event) {
        if (event && event.pointerType === "touch") return;
        self.recentre(state);
      };
      var onOut = function (event) {
        if (event.pointerType === "touch") return;
        if (!event.relatedTarget) self.recentre(state);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("touchstart", onTouch, { passive: true });
      window.addEventListener("touchmove", onTouch, { passive: true });
      window.addEventListener("touchend", onTouchEnd, { passive: true });
      window.addEventListener("touchcancel", onTouchEnd, { passive: true });
      window.addEventListener("blur", onLeave);
      window.addEventListener("pointerout", onOut, { passive: true });
      document.addEventListener("mouseleave", onLeave);
      document.documentElement.addEventListener("mouseleave", onLeave);
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    static spring(pos, vel, target, dt, k, c) {
      var acc = (target - pos) * k - vel * c;
      var v = vel + acc * dt;
      return { pos: pos + v * dt, vel: v };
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
      if (state.pointerOn) {
        // The pointer is leading; idle looks and tilts would fight the follow.
        state.idleKind = "";
        state.idleUntil = 0;
        state.idleLookX = 0;
        state.idleLookY = 0;
        state.idleTilt = 0;
        if (state.nextIdle < now + 1500) this.queueIdle(state, now);
        return;
      }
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
      pose.bob = -bounce * 6.5;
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

      var dt = this.clamp((now - state.lastT) / 1000, 0.001, 0.033);
      state.lastT = now;
      if (state.followUntil && now > state.followUntil) this.recentre(state);

      var bob = 0;
      var leanX = 0;
      var leanY = 0;
      var rot = 0;
      var breath = 1;
      var eyeX = 0;
      var eyeY = 0;
      var squashX = 1;
      var squashY = 1;
      var sproutRot = 0;
      var earLRot = 0;
      var earRRot = 0;
      var hover = state.hover;

      // Pupils: quick lerp, runs under reduced motion too.
      var eyeK = 1 - Math.exp(-dt * 30);
      state.eyeFx += ((state.pointerOn ? state.eyeTx : state.targetX) - state.eyeFx) * eyeK;
      state.eyeFy += ((state.pointerOn ? state.eyeTy : state.targetY) - state.eyeFy) * eyeK;

      if (!state.reduced) {
        var sx0 = this.spring(state.curX, state.vx, state.targetX, dt, 130, 9.5);
        var sy0 = this.spring(state.curY, state.vy, state.targetY, dt, 130, 9.5);
        state.curX = sx0.pos; state.vx = sx0.vel;
        state.curY = sy0.pos; state.vy = sy0.vel;
        state.hover += ((state.hoverOn ? 1 : 0) - state.hover) * 0.2;
        hover = state.hover;
        var t = (now - state.born) / 1000;
        bob = Math.sin(t * 1.35) * 0.7 - hover * 2.4;
        breath = 1 + Math.sin(t * 1.55) * 0.028;
        leanX = state.curX * 5.5;
        leanY = state.curY * 4;
        var follow = this.clamp(state.curX * MAX_ROT, -MAX_ROT - 3, MAX_ROT + 3);
        rot = follow + Math.sin(t * 16) * 3.4 * hover + state.idleTilt;

        // Squash and stretch from follow speed.
        var speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
        var sq = this.clamp(speed * 0.06, 0, 0.2);
        var dirX = speed > 0.01 ? (Math.abs(state.vx) - Math.abs(state.vy)) / speed : 0;
        squashX = 1 + sq * dirX;
        squashY = 1 - sq * dirX * 0.9;

        // Sprout lags the body, so it trails and then settles.
        var sp = this.spring(state.sprout, state.sproutV, follow, dt, 40, 4.2);
        state.sprout = sp.pos; state.sproutV = sp.vel;
        sproutRot = this.clamp((state.sprout - follow) * 2 - state.vx * 3, -36, 36);
        // Ears trail a little less than the sprout, and one after the other.
        var el = this.spring(state.earL, state.earLV, follow, dt, 85, 6);
        state.earL = el.pos; state.earLV = el.vel;
        var er2 = this.spring(state.earR, state.earRV, follow, dt, 65, 5.5);
        state.earR = er2.pos; state.earRV = er2.vel;
        earLRot = this.clamp((state.earL - follow) * 1.5 - state.vx * 2, -28, 28);
        earRRot = this.clamp((state.earR - follow) * 1.5 - state.vx * 2, -28, 28);
      } else {
        state.curX = 0;
        state.curY = 0;
        state.vx = 0;
        state.vy = 0;
        state.sprout = 0;
        state.sproutV = 0;
        state.earL = 0; state.earLV = 0; state.earR = 0; state.earRV = 0;
        state.hover = 0;
        hover = 0;
      }

      eyeX = (state.eyeFx + state.idleLookX) * EYE_RX;
      eyeY = (state.eyeFy + state.idleLookY) * (state.eyeFy + state.idleLookY < 0 ? EYE_UP : EYE_DOWN);
      // Keep the pupil inside the mask hole (ellipse).
      var ex = eyeX / 2.88;
      var ey = eyeY / (eyeY < 0 ? 1.38 : 2.4);
      var er = Math.sqrt(ex * ex + ey * ey);
      if (er > 1) {
        eyeX /= er;
        eyeY /= er;
      }

      var pose = this.reactionPose(state, now);
      var st = state.reduced ? { bob: 0, sx: 1, sy: 1, rot: 0, wide: 1 } : this.startlePose(state, now);
      var base = state.reduced ? 1 : state.baseScale;
      var sx = this.clamp(pose.sx * st.sx * squashX * base * (1 + hover * 0.14), 0.7, 1.5);
      var sy = this.clamp(pose.sy * st.sy * squashY * breath * base * (1 + hover * 0.14), 0.7, 1.5);
      bob += pose.bob + st.bob;
      rot += pose.rot + st.rot;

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
      state.earLEl.setAttribute("transform", "rotate(" + earLRot.toFixed(3) + " 17 15)");
      state.earREl.setAttribute("transform", "rotate(" + earRRot.toFixed(3) + " 31 15)");
      state.sproutEl.setAttribute(
        "transform",
        "rotate(" + sproutRot.toFixed(3) + " " + SPROUT_X + " " + SPROUT_Y + ")"
      );
      state.eyeTrack.setAttribute(
        "transform",
        "translate(" + eyeX.toFixed(3) + " " + eyeY.toFixed(3) + ")"
      );
      state.eyeBlink.style.transform =
        "scale(" + st.wide.toFixed(3) + "," + (st.wide * state.blinkS).toFixed(3) + ")";
      state.eyeBlink.setAttribute("opacity", pose.happy > 0.4 ? "0" : "1");
      state.eyesHappy.setAttribute("opacity", Math.max(0, Math.min(1, pose.happy)).toFixed(3));
      state.heart.setAttribute("opacity", Math.max(0, Math.min(1, pose.heart)).toFixed(3));
      state.heart.setAttribute("transform", "translate(0 " + pose.heartY.toFixed(3) + ")");
      state.sparkle.setAttribute("opacity", Math.max(0, Math.min(1, pose.sparkle)).toFixed(3));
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
        sproutEl: host.querySelector(".nd-mascot-sprout"),
        earLEl: host.querySelector(".nd-mascot-ear-l"),
        earREl: host.querySelector(".nd-mascot-ear-r"),
        baseScale: host.getAttribute("data-nd-mascot") === "buddy" ? 1 : BASE_SCALE,
        eyeTrack: host.querySelector(".nd-mascot-eye-track"),
        eyeBlink: host.querySelector(".nd-mascot-eye-blink"),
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
        vx: 0,
        vy: 0,
        eyeFx: 0,
        eyeFy: 0,
        sprout: 0,
        sproutV: 0,
        earL: 0, earLV: 0, earR: 0, earRV: 0,
        eyeTx: 0,
        eyeTy: 0,
        pointerDist: 9999,
        near: false,
        startleAt: 0,
        followUntil: 0,
        lastT: performance.now(),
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
          state.curX = 0;
          state.curY = 0;
          state.vx = 0;
          state.vy = 0;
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
