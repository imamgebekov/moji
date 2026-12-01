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
    filter.querySelector("feDisplacementMap").setAttribute("scale", Math.round(L * .3));
  }

  var pos = null, vel = [0, 0], ptr = null, rect = null, t0 = performance.now();
  window.addEventListener("scroll", function () { rect = null; }, { passive: true });
  function place(cx, cy, s, vx, vy) {
    var x = cx - L / 2, y = cy - L / 2;
    // лёгкая «капля»: при движении линза чуть вытягивается по направлению хода
    var sp = Math.min(1, Math.hypot(vx || 0, vy || 0) / 2200), a = Math.atan2(vy || 0, vx || 0) * 180 / Math.PI;
    lens.style.setProperty("--x", x.toFixed(1) + "px");
    lens.style.setProperty("--y", y.toFixed(1) + "px");
    lens.style.setProperty("--s", s.toFixed(4));
    lens.style.setProperty("--a", a.toFixed(1) + "deg");
    lens.style.setProperty("--st", (sp * .07).toFixed(4));
    var o = cx.toFixed(1) + "px " + cy.toFixed(1) + "px", tr = "translate(" + (-x).toFixed(1) + "px," + (-y).toFixed(1) + "px) scale(";
    layers.forEach(function (l) { l.el.style.transformOrigin = o; l.el.style.transform = tr + l.m + ")"; });
  }
  // куда тянется линза: за курсором, если он рядом, иначе — медленная прогулка по логотипу
  function target(t) {
    var m = L / 2 * .85;
    if (ptr) {
      var r = rect || (rect = stage.getBoundingClientRect());
      var px = ptr[0] - r.left, py = ptr[1] - r.top, pad = 140;
      if (px > -pad && px < W + pad && py > -pad && py < H + pad) {
        return [Math.max(m, Math.min(W - m, px)), Math.max(m, Math.min(H - m, py)), true];
      }
    }
    var cx = W * (.5 + .27 * Math.sin(t * .21)), cy = H * (.5 + .13 * Math.sin(t * .33 + 1.2));
    return [Math.max(m, Math.min(W - m, cx)), Math.max(m, Math.min(H - m, cy)), false];
  }

  var running = false, visible = true, last = 0;
  function frame(now) {
    if (!running) return;
    var t = (now - t0) / 1000, dt = Math.min(1 / 30, (now - (last || now)) / 1000); last = now;
    var tg = target(t);
    if (!pos) pos = [tg[0], tg[1]];
    // пружина: к курсору — быстро и упруго, на прогулке — мягко
    var k = tg[2] ? 120 : 10, c = 2 * Math.sqrt(k) * (tg[2] ? .78 : 1);
    for (var i = 0; i < 2; i++) {
      var acc = k * (tg[i] - pos[i]) - c * vel[i];
      vel[i] += acc * dt;
      pos[i] += vel[i] * dt;
    }
    place(pos[0], pos[1], 1 + .03 * Math.sin(t * 1.15), vel[0], vel[1]);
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
