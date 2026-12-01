/*
  Стеклянная линза в шапке страниц (меню, контакты).
  Под линзой — логотип; внутри линзы он увеличен, а по краям преломляется
  (SVG-фильтр со смещением по карте glass-map.png). Линза медленно плавает,
  чуть «дышит» и тянется к курсору. Работает, только пока видна на экране;
  при «уменьшении движения» стоит на месте.
*/
(function () {
  "use strict";
  var stage = document.querySelector(".glass-stage");
  if (!stage) return;
  var lens = stage.querySelector(".glass-lens");
  // слои с картинкой внутри линзы: основной и (для Safari) кольца по краю
  var layers = [].slice.call(stage.querySelectorAll("[data-m]")).map(function (el) {
    return { el: el.querySelector(".glass-inner"), m: parseFloat(el.dataset.m) };
  });
  var ua = navigator.userAgent;
  var webkit = (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) ||
    /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (webkit) stage.classList.add("is-rings");
  else layers = layers.slice(0, 1);
  var filter = document.getElementById("glass-refract");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W, H, L; // размер сцены и линзы
  function measure() {
    W = stage.offsetWidth; H = stage.offsetHeight;
    L = lens.offsetWidth;
    layers.forEach(function (l) { l.el.style.width = W + "px"; l.el.style.height = H + "px"; });
    // карта смещения и область фильтра — по размеру линзы
    [filter].concat([].slice.call(filter.querySelectorAll("feImage"))).forEach(function (el) {
      el.setAttribute("width", L); el.setAttribute("height", L);
    });
    filter.querySelector("feDisplacementMap").setAttribute("scale", Math.round(L * .24));
  }

  var pos = null, ptr = null, rect = null, t0 = performance.now();
  window.addEventListener("scroll", function () { rect = null; }, { passive: true });
  function place(cx, cy, s) {
    var x = cx - L / 2, y = cy - L / 2;
    lens.style.setProperty("--x", x.toFixed(1) + "px");
    lens.style.setProperty("--y", y.toFixed(1) + "px");
    lens.style.setProperty("--s", s.toFixed(4));
    var o = cx.toFixed(1) + "px " + cy.toFixed(1) + "px", tr = "translate(" + (-x).toFixed(1) + "px," + (-y).toFixed(1) + "px) scale(";
    layers.forEach(function (l) { l.el.style.transformOrigin = o; l.el.style.transform = tr + l.m + ")"; });
  }
  function target(t) {
    // плавный путь по логотипу
    var cx = W * (.5 + .27 * Math.sin(t * .21)), cy = H * (.5 + .13 * Math.sin(t * .33 + 1.2));
    if (ptr) {
      var r = rect || (rect = stage.getBoundingClientRect());
      var px = ptr[0] - r.left, py = ptr[1] - r.top;
      var d = Math.hypot(px - cx, py - cy);
      if (d < W) { var k = .45 * (1 - d / W); cx += (px - cx) * k; cy += (py - cy) * k; }
    }
    var m = L / 2 * .9;
    return [Math.max(m, Math.min(W - m, cx)), Math.max(m, Math.min(H - m, cy))];
  }

  var running = false, visible = true, last = 0;
  function frame(now) {
    if (!running) return;
    var t = (now - t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    var tg = target(t);
    if (!pos) pos = tg;
    var k = 1 - Math.exp(-dt * 3);
    pos = [pos[0] + (tg[0] - pos[0]) * k, pos[1] + (tg[1] - pos[1]) * k];
    place(pos[0], pos[1], 1 + .035 * Math.sin(t * 1.15));
    requestAnimationFrame(frame);
  }
  function update() {
    var should = visible && !document.hidden && !reduce;
    if (should && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!should) running = false;
  }

  measure();
  place(W * .62, H * .5, 1);
  window.addEventListener("resize", function () { rect = null; measure(); if (!running) place(W * .62, H * .5, 1); });
  if (reduce) return;
  document.addEventListener("pointermove", function (e) { ptr = [e.clientX, e.clientY]; }, { passive: true });
  document.addEventListener("visibilitychange", update);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; update(); }).observe(stage);
  }
  update();
})();
