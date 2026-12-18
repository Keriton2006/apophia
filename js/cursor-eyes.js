/* ==========================================================================
   cursor-eyes.js : a pair of eyes whose pupils follow the cursor.
   - Pupils are clamped inside each eye, calculated per eye so they converge.
   - Pointer events cover mouse, pen and touch.
   - With no input for a moment (or on touch devices) the eyes drift on a
     gentle idle path and blink at random intervals.
   - Eyes are decorative (aria-hidden, pointer-events none) and never block content.
   - prefers-reduced-motion: pupils stay centred, no tracking, no blinking.
   ========================================================================== */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var groups = Array.prototype.slice.call(document.querySelectorAll("[data-eyes]"));
  if (!groups.length || reduce) { return; }

  var target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  var lastInput = 0;
  var lastType = "mouse";
  var running = false;
  var visible = new Set();

  var eyes = [];
  groups.forEach(function (g) {
    Array.prototype.slice.call(g.querySelectorAll(".eye")).forEach(function (eye) {
      eyes.push({ el: eye, pupil: eye.querySelector(".eye__pupil"), group: g, x: 0, y: 0, cx: 0, cy: 0, r: 0, max: 0 });
    });
  });

  function measure() {
    eyes.forEach(function (e) {
      var rect = e.el.getBoundingClientRect();
      e.cx = rect.left + rect.width / 2;
      e.cy = rect.top + rect.height / 2;
      e.r = rect.width / 2;
      e.max = Math.max(0, e.r - e.pupil.offsetWidth / 2 - 3);
    });
  }

  function onPointer(ev) {
    target.x = ev.clientX; target.y = ev.clientY;
    lastInput = performance.now();
    lastType = ev.pointerType || "mouse";
    kick();
  }
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  document.addEventListener("mouseleave", function () { lastInput = 0; kick(); });
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", measure, { passive: true });

  function idlePoint(t) {
    /* A slow figure of eight, wide enough for the pupils to travel across the eye */
    var w = window.innerWidth, h = window.innerHeight;
    return { x: w / 2 + Math.sin(t / 1900) * w * 0.4, y: h / 2 + Math.sin(t / 1300) * Math.cos(t / 2300) * h * 0.4 };
  }

  function frame(now) {
    var idleAfter = lastType === "touch" ? 1800 : 4500;
    var idle = now - lastInput > idleAfter;
    var aim = idle ? idlePoint(now) : target;
    var moving = idle;

    eyes.forEach(function (e) {
      if (!visible.has(e.group)) { return; }
      var dx = aim.x - e.cx, dy = aim.y - e.cy;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var pull = Math.min(1, dist / (e.r * 2.2));
      var tx = (dx / dist) * e.max * pull;
      var ty = (dy / dist) * e.max * pull;
      var k = idle ? 0.045 : 0.2;
      var nx = e.x + (tx - e.x) * k;
      var ny = e.y + (ty - e.y) * k;
      if (Math.abs(nx - e.x) > 0.02 || Math.abs(ny - e.y) > 0.02) { moving = true; }
      e.x = nx; e.y = ny;
      e.pupil.style.setProperty("--px", nx.toFixed(2) + "px");
      e.pupil.style.setProperty("--py", ny.toFixed(2) + "px");
    });

    if (moving && !document.hidden && visible.size) { requestAnimationFrame(frame); } else { running = false; }
  }

  function kick() {
    if (running || document.hidden || !visible.size) { return; }
    running = true;
    requestAnimationFrame(frame);
  }

  /* Only animate eyes that are on screen */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { visible.add(en.target); } else { visible.delete(en.target); }
      });
      measure();
      kick();
    });
    groups.forEach(function (g) { io.observe(g); });
  } else {
    groups.forEach(function (g) { visible.add(g); });
  }
  document.addEventListener("visibilitychange", kick);
  setInterval(kick, 1500); /* lets the idle drift begin after a pause in input */
  window.addEventListener("load", function () { measure(); kick(); });
  measure();

  /* Random blinking */
  function blink() {
    groups.forEach(function (g) {
      g.classList.add("is-blinking");
      setTimeout(function () { g.classList.remove("is-blinking"); }, 240);
    });
    setTimeout(blink, 3000 + Math.random() * 4500);
  }
  setTimeout(blink, 2500);
})();
