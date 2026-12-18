/* ==========================================================================
   animations.js : scroll reveals, split text, staggered cards,
   animated statistics and timeline progress.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CFG = window.SITE_CONFIG || {};

  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* Split headings into words so each can rise from a mask */
  $$("[data-split]").forEach(function (el) {
    var text = el.textContent.replace(/\s+/g, " ").trim();
    el.setAttribute("aria-label", text);
    el.innerHTML = "";
    text.split(" ").forEach(function (word, i, all) {
      var w = document.createElement("span");
      w.className = "w"; w.setAttribute("aria-hidden", "true"); w.style.setProperty("--i", i);
      var inner = document.createElement("span");
      inner.textContent = word;
      w.appendChild(inner);
      el.appendChild(w);
      if (i < all.length - 1) { el.appendChild(document.createTextNode(" ")); }
    });
  });

  /* Stagger groups */
  $$("[data-stagger]").forEach(function (group) {
    var step = parseInt(group.getAttribute("data-stagger"), 10) || 90;
    $$(":scope > [data-reveal]", group).forEach(function (child, i) { child.style.setProperty("--d", i * step + "ms"); });
  });

  /* Statistics: render only verified figures from js/config.js */
  var statsBox = document.querySelector("[data-stats]");
  if (statsBox) {
    var list = CFG.stats || [];
    if (!list.length) {
      var holder = statsBox.closest("[data-stats-section]");
      (holder || statsBox).hidden = true;
    } else {
      statsBox.innerHTML = "";
      list.forEach(function (s, i) {
        var d = document.createElement("div");
        d.className = "stat"; d.setAttribute("data-reveal", ""); d.style.setProperty("--d", i * 100 + "ms");
        var v = document.createElement("div"); v.className = "stat__v";
        v.setAttribute("data-count", s.value); v.setAttribute("data-suffix", s.suffix || "");
        v.textContent = (s.value + (s.suffix || ""));
        var l = document.createElement("div"); l.className = "stat__l"; l.textContent = s.label;
        d.appendChild(v); d.appendChild(l); statsBox.appendChild(d);
      });
    }
  }

  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) { return; }
    if (reduce) { el.textContent = target.toLocaleString() + suffix; return; }
    var start = null, dur = 1800;
    function step(t) {
      if (start === null) { start = t; }
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) { requestAnimationFrame(step); }
    }
    el.textContent = "0" + suffix;
    requestAnimationFrame(step);
  }

  /* Observer starts once the loader has finished so hero reveals are seen */
  var targets = $$("[data-reveal], [data-split], [data-mask], .t-item");
  function start() {
    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      $$("[data-count]").forEach(countUp);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        var el = entry.target;
        el.classList.add("is-visible");
        $$("[data-count]", el).forEach(countUp);
        if (el.hasAttribute("data-count")) { countUp(el); }
        io.unobserve(el);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el) { io.observe(el); });
  }
  if (root.classList.contains("is-ready")) { start(); } else { document.addEventListener("apophia:ready", start, { once: true }); }

  /* Timeline progress line follows the scroll position */
  var tl = document.querySelector(".timeline");
  if (tl && !reduce) {
    var raf = false;
    var update = function () {
      raf = false;
      var r = tl.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.6 - r.top) / r.height;
      tl.style.setProperty("--pg", Math.max(0, Math.min(1, p)).toFixed(4));
    };
    window.addEventListener("scroll", function () { if (!raf) { raf = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  } else if (tl) {
    tl.style.setProperty("--pg", 1);
  }
})();
