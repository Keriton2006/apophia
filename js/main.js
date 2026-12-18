/* ==========================================================================
   main.js : loader, navigation, page transitions, config rendering,
   contact form validation and toasts.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var CFG = window.SITE_CONFIG || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function toast(message) {
    var region = $("#toasts");
    if (!region) { return; }
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    region.appendChild(el);
    setTimeout(function () {
      el.classList.add("is-out");
      setTimeout(function () { el.remove(); }, 320);
    }, 3600);
  }
  window.apophiaToast = toast;

  if (/[?&]edit(=|&|$)/.test(location.search)) { root.classList.add("edit-mode"); }

  /* ---------- loader ---------- */
  function finishLoading() {
    root.classList.add("is-ready");
    document.dispatchEvent(new CustomEvent("apophia:ready"));
  }

  var loader = $("#loader");
  if (root.classList.contains("has-loader") && loader) {
    var started = Date.now();
    var done = false;
    var hide = function () {
      if (done) { return; }
      done = true;
      var wait = Math.max(0, (reduce ? 300 : 1200) - (Date.now() - started));
      setTimeout(function () {
        loader.classList.add("is-done");
        try { sessionStorage.setItem("aph-seen", "1"); } catch (e) { /* storage unavailable */ }
        setTimeout(function () { root.classList.remove("has-loader"); }, 650);
        finishLoading();
      }, wait);
    };
    if (document.readyState === "complete") { hide(); } else { window.addEventListener("load", hide); }
    setTimeout(hide, 3500);
  } else {
    finishLoading();
  }

  /* ---------- navigation ---------- */
  var nav = $("#nav");
  var burger = $("#burger");
  var menu = $("#primary-nav");
  var progress = $(".nav__progress");
  var ticking = false;

  function onScroll() {
    if (ticking) { return; }
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (nav) { nav.classList.toggle("is-solid", y > 40); }
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.setProperty("--p", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    if (!burger || !menu) { return; }
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    document.body.classList.toggle("no-scroll", open);
    if (open) { var first = $("a", menu); if (first) { setTimeout(function () { first.focus({ preventScroll: true }); }, 50); } }
  }
  if (burger && menu) {
    burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1180) { setMenu(false); } });
  }

  /* ---------- page transitions ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    if (a.target && a.target !== "_self") { return; }
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|https?:)/i.test(href)) { return; }
    if (a.hasAttribute("download")) { return; }
    if (reduce) { return; }
    e.preventDefault();
    root.classList.add("is-leaving");
    setTimeout(function () { window.location.href = a.href; }, 320);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { root.classList.remove("is-leaving"); } });

  /* ---------- config driven content ---------- */
  function renderContact() {
    $$("[data-config='email']").forEach(function (el) {
      if (CFG.email) {
        el.innerHTML = "";
        var a = document.createElement("a");
        a.href = "mailto:" + CFG.email;
        a.textContent = CFG.email;
        el.appendChild(a);
      }
    });
    $$("[data-config='phone']").forEach(function (el) {
      if (CFG.phone) {
        el.innerHTML = "";
        var a = document.createElement("a");
        a.href = "tel:" + CFG.phone.replace(/[^\d+]/g, "");
        a.textContent = CFG.phone;
        el.appendChild(a);
      }
    });
    $$("[data-socials]").forEach(function (box) {
      box.innerHTML = "";
      (CFG.socials || []).forEach(function (s) {
        var el;
        if (s.url) {
          el = document.createElement("a");
          el.href = s.url; el.target = "_blank"; el.rel = "noopener noreferrer";
          el.className = "social"; el.textContent = s.name;
        } else {
          el = document.createElement("button");
          el.type = "button"; el.className = "social is-placeholder";
          el.textContent = s.name;
          el.title = "Add the verified " + s.name + " link in js/config.js";
          el.addEventListener("click", function () { toast("Add the verified " + s.name + " link in js/config.js"); });
        }
        box.appendChild(el);
      });
    });
  }
  renderContact();

  /* ---------- contact form ---------- */
  var form = $("#contact-form");
  if (form) {
    var status = $("#form-status");
    var msg = $("#message");
    var counter = $("#message-count");
    var MIN_MSG = 20;
    var demo = $("#form-demo");
    if (demo && !CFG.formEndpoint) { demo.hidden = false; }

    var rules = {
      name: function (v) { return v.trim().length >= 2 ? "" : "Please enter your name."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address."; },
      subject: function (v) { return v ? "" : "Please choose a subject."; },
      message: function (v) { return v.trim().length >= MIN_MSG ? "" : "Please write at least " + MIN_MSG + " characters."; }
    };

    function check(field) {
      var input = form.elements[field];
      var wrap = input.closest(".field");
      var err = $(".field__err", wrap);
      var text = rules[field](input.value);
      wrap.classList.toggle("has-error", !!text);
      input.setAttribute("aria-invalid", text ? "true" : "false");
      err.textContent = text;
      return !text;
    }

    Object.keys(rules).forEach(function (f) {
      var input = form.elements[f];
      input.addEventListener("blur", function () { check(f); });
      input.addEventListener("input", function () { if (input.closest(".field").classList.contains("has-error")) { check(f); } });
    });
    if (msg && counter) {
      msg.addEventListener("input", function () { counter.textContent = msg.value.trim().length + " characters"; });
    }

    var params = new URLSearchParams(location.search);
    if (params.get("subject") && form.elements.subject) { form.elements.subject.value = params.get("subject"); }

    function setStatus(kind, html) {
      status.hidden = false;
      status.className = "form__status is-" + kind;
      status.innerHTML = html;
      status.focus();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.elements.website && form.elements.website.value) { return; } /* honeypot */
      var firstBad = null;
      Object.keys(rules).forEach(function (f) { if (!check(f) && !firstBad) { firstBad = form.elements[f]; } });
      if (firstBad) {
        firstBad.focus();
        setStatus("err", "Please correct the highlighted fields and try again.");
        return;
      }

      var data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        subject: form.elements.subject.value,
        message: form.elements.message.value.trim()
      };

      if (!CFG.formEndpoint) {
        var body = "Name: " + data.name + "\nEmail: " + data.email + "\n\n" + data.message;
        var mailto = CFG.email ? "mailto:" + encodeURIComponent(CFG.email) + "?subject=" + encodeURIComponent(data.subject) + "&body=" + encodeURIComponent(body) : "";
        setStatus("info",
          "<strong>Your message was checked but not sent.</strong> This site has no backend connected yet. " +
          "The site owner must set <code>formEndpoint</code> in <code>js/config.js</code> to receive messages." +
          (mailto ? ' You can <a href="' + mailto + '">send it from your email app</a> instead.' : ""));
        return;
      }

      var btn = $("button[type='submit']", form);
      btn.disabled = true;
      setStatus("info", "Sending your message...");
      fetch(CFG.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) { throw new Error("Request failed"); }
        form.reset();
        if (counter) { counter.textContent = "0 characters"; }
        setStatus("ok", "<strong>Thank you.</strong> Your message has been sent.");
      }).catch(function () {
        setStatus("err", "Sorry, your message could not be sent. Please try again in a moment.");
      }).then(function () { btn.disabled = false; });
    });
  }

  /* ---------- vision cards ---------- */
  $$(".vcard__btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".vcard");
      var open = !card.classList.contains("is-open");
      card.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  /* ---------- About hero image slideshow ---------- */
  (function initHeroSlide() {
    var slides = $$(".page-hero__slide");
    if (slides.length < 2 || reduce) { return; }
    var i = 0;
    setInterval(function () {
      slides[i].classList.remove("is-active");
      i = (i + 1) % slides.length;
      slides[i].classList.add("is-active");
    }, 5200);
  })();

  /* ---------- Philosophy balloons + fireworks ---------- */
  (function initPhilosophyFX() {
    var section = $("#philosophy");
    if (!section || reduce) { return; }
    var balloonsBox = $("#fx-balloons");
    var fireworksBox = $("#fx-fireworks");
    if (!balloonsBox || !fireworksBox) { return; }

    var balloonColors = ["#c8102e", "#0a1f4f", "#d4a017", "#e8b4b8", "#2d5a87", "#f5d76e"];
    var burstColors = ["#c8102e", "#d4a017", "#ffffff", "#0a1f4f", "#ff6b6b", "#f0c040"];

    function spawnBalloon() {
      var b = document.createElement("span");
      b.className = "fx-balloon";
      var size = 18 + Math.random() * 22;
      b.style.width = size + "px";
      b.style.height = size * 1.25 + "px";
      b.style.left = Math.random() * 100 + "%";
      b.style.background = balloonColors[Math.floor(Math.random() * balloonColors.length)];
      b.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
      b.style.setProperty("--rot", (Math.random() * 30 - 15) + "deg");
      b.style.animationDuration = (9 + Math.random() * 8) + "s";
      b.style.animationDelay = (Math.random() * 2) + "s";
      balloonsBox.appendChild(b);
      setTimeout(function () { b.remove(); }, 18000);
    }

    function spawnBurst() {
      var burst = document.createElement("span");
      burst.className = "fx-burst";
      burst.style.left = (10 + Math.random() * 80) + "%";
      burst.style.top = (15 + Math.random() * 60) + "%";
      var color = burstColors[Math.floor(Math.random() * burstColors.length)];
      burst.style.background = color;
      var count = 8 + Math.floor(Math.random() * 6);
      for (var p = 0; p < count; p++) {
        var particle = document.createElement("i");
        var angle = (p / count) * Math.PI * 2;
        var dist = 28 + Math.random() * 36;
        particle.style.background = color;
        particle.style.setProperty("--dx", Math.cos(angle) * dist + "px");
        particle.style.setProperty("--dy", Math.sin(angle) * dist + "px");
        particle.style.animationDelay = (Math.random() * 0.08) + "s";
        burst.appendChild(particle);
      }
      fireworksBox.appendChild(burst);
      setTimeout(function () { burst.remove(); }, 1200);
    }

    var balloonTimer = null;
    var burstTimer = null;
    var running = false;

    function startFX() {
      if (running) { return; }
      running = true;
      for (var n = 0; n < 5; n++) { setTimeout(spawnBalloon, n * 600); }
      balloonTimer = setInterval(spawnBalloon, 1800);
      burstTimer = setInterval(spawnBurst, 1400);
      spawnBurst();
    }

    function stopFX() {
      running = false;
      clearInterval(balloonTimer);
      clearInterval(burstTimer);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { startFX(); } else { stopFX(); }
        });
      }, { threshold: 0.15 });
      io.observe(section);
    } else {
      startFX();
    }
  })();
})();
