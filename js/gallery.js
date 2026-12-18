/* ==========================================================================
   gallery.js : filters, smooth image loading and the fullscreen viewer
   with buttons, keyboard and touch swipe navigation.
   ========================================================================== */
(function () {
  "use strict";

  var grid = document.getElementById("gallery-grid");
  if (!grid) { return; }

  var items = Array.prototype.slice.call(grid.querySelectorAll(".g-item"));
  var filters = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var box = document.getElementById("lightbox");
  var stage = box.querySelector(".lb__stage");
  var stageImg = document.createElement("img");
  stageImg.alt = "";
  var capEl = box.querySelector(".lb__cap");
  var countEl = box.querySelector(".lb__count");
  var closeBtn = box.querySelector(".lb__close");
  var prevBtn = box.querySelector(".lb__prev");
  var nextBtn = box.querySelector(".lb__next");

  var current = 0;
  var lastFocus = null;

  /* Smooth image loading */
  items.forEach(function (item) {
    var img = item.querySelector("img");
    var show = function () { img.classList.add("is-loaded"); };
    if (img.complete && img.naturalWidth) { show(); } else { img.addEventListener("load", show); img.addEventListener("error", show); }
  });

  function visibleItems() { return items.filter(function (i) { return !i.classList.contains("is-hidden"); }); }

  /* Filters */
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.getAttribute("data-filter");
      filters.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      items.forEach(function (item) {
        var match = cat === "all" || item.getAttribute("data-cat").split(" ").indexOf(cat) !== -1;
        item.classList.toggle("is-hidden", !match);
      });
    });
  });

  /* Viewer */
  function render(index, animate) {
    var list = visibleItems();
    if (!list.length) { return; }
    current = (index + list.length) % list.length;
    var item = list[current];
    var full = item.getAttribute("data-full");
    var alt = item.querySelector("img").alt;
    var swap = function () {
      stageImg.src = full;
      stageImg.alt = alt;
      stageImg.classList.remove("is-swapping");
    };
    capEl.innerHTML = "";
    var small = document.createElement("small"); small.textContent = item.getAttribute("data-label");
    capEl.appendChild(small);
    capEl.appendChild(document.createTextNode(item.getAttribute("data-title")));
    countEl.textContent = (current + 1) + " / " + list.length;
    if (animate) {
      stageImg.classList.add("is-swapping");
      setTimeout(swap, 180);
    } else { swap(); }
    /* Preload neighbours */
    [current + 1, current - 1].forEach(function (n) {
      var nb = list[(n + list.length) % list.length];
      var pre = new Image(); pre.src = nb.getAttribute("data-full");
    });
  }

  function open(item) {
    var list = visibleItems();
    lastFocus = document.activeElement;
    stage.appendChild(stageImg);
    box.hidden = false;
    document.body.classList.add("no-scroll");
    render(list.indexOf(item), false);
    requestAnimationFrame(function () { box.classList.add("is-open"); closeBtn.focus(); });
  }

  function close() {
    box.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    setTimeout(function () { box.hidden = true; stageImg.removeAttribute("src"); if (stageImg.parentNode) { stageImg.parentNode.removeChild(stageImg); } }, 350);
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  items.forEach(function (item) { item.addEventListener("click", function () { open(item); }); });
  closeBtn.addEventListener("click", close);
  prevBtn.addEventListener("click", function () { render(current - 1, true); });
  nextBtn.addEventListener("click", function () { render(current + 1, true); });
  stage.addEventListener("click", function (e) { if (e.target === stage) { close(); } });

  document.addEventListener("keydown", function (e) {
    if (box.hidden) { return; }
    if (e.key === "Escape") { close(); }
    else if (e.key === "ArrowRight") { render(current + 1, true); }
    else if (e.key === "ArrowLeft") { render(current - 1, true); }
    else if (e.key === "Tab") {
      var f = [closeBtn, prevBtn, nextBtn];
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  /* Touch swipe */
  var sx = 0, sy = 0;
  stage.addEventListener("touchstart", function (e) { sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { render(current + (dx < 0 ? 1 : -1), true); }
  }, { passive: true });
})();
