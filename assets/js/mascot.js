/*
  Печенька и облачко — живые стикеры Moji на главной.
  Картинки лежат в mascot-art.js (обведены в SVG из присланных наклеек).

  Они живут у нижнего края экрана: печенька гуляет, облачко летает следом.
  Время от времени разыгрывают сценки: облачко поливает печеньку посыпкой,
  они встречаются и дарят друг другу сердечко, облачко прячет печеньку,
  облачко засыпает, а печенька его будит. Глазами следят за курсором.
  Не останавливаются над кнопками и ссылками. Крестик скрывает обоих
  (запоминается в браузере). Если в системе включено «уменьшение движения»,
  просто стоят в углу.
*/
(function () {
  "use strict";
  var ART = window.MOJI_ART;
  if (!ART || !document.getElementById("showcase")) return; // только главная

  var KEY = "moji-pals-hidden";
  try { if (localStorage.getItem(KEY) === "1") return; } catch (e) {}
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var stage = document.createElement("div");
  stage.className = "pals" + (reduce ? " is-still" : "");
  stage.innerHTML =
    '<div class="pal pal-cloud"><span class="pal-float">' + ART.cloud + '</span></div>' +
    '<div class="pal pal-cookie"><span class="pal-flip">' + ART.cookie + '</span>' +
    '<button class="pals-hide" type="button" aria-label="Скрыть печеньку и облачко">×</button>' +
    '<span class="pal-bubble" aria-live="polite"></span></div>';
  document.body.appendChild(stage);

  var cookie = stage.querySelector(".pal-cookie");
  var cloud = stage.querySelector(".pal-cloud");
  var bubble = stage.querySelector(".pal-bubble");
  var ckEyes = cookie.querySelector(".ck-eyes");
  var clEyes = cloud.querySelector(".cl-eyes");

  /* ---------- состояние ---------- */
  var ck = { x: 24, dir: 1, target: null, speed: 55 };
  var cl = { x: 8, y: 120, tx: 8, ty: 120, follow: true, ease: 1.6 };
  function cw() { return cookie.offsetWidth; }
  function clw() { return cloud.offsetWidth; }
  function maxX(w) { return window.innerWidth - w - 12; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function render() {
    cookie.style.transform = "translate3d(" + ck.x.toFixed(1) + "px,0,0)";
    cloud.style.transform = "translate3d(" + cl.x.toFixed(1) + "px," + (-cl.y).toFixed(1) + "px,0)";
    cookie.style.setProperty("--dir", ck.dir);
  }
  render();

  /* ---------- глаза следят за курсором ---------- */
  var looking = null;
  function look(el, g, px, py, k) {
    var r = el.getBoundingClientRect();
    var dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
    var d = Math.max(1, Math.hypot(dx, dy)), m = Math.min(k, d / 25);
    var sx = el === cookie ? ck.dir : 1; // печенька может быть отзеркалена
    g.style.transform = "translate(" + (dx / d * m * sx).toFixed(1) + "px," + (dy / d * m).toFixed(1) + "px)";
  }
  function lookAt(px, py) { look(cookie, ckEyes, px, py, 14); look(cloud, clEyes, px, py, 16); }
  if (!reduce) {
    document.addEventListener("pointermove", function (e) { looking = [e.clientX, e.clientY]; }, { passive: true });
  }

  /* ---------- моргание ---------- */
  function blink(el) {
    el.classList.add("is-blink");
    setTimeout(function () { el.classList.remove("is-blink"); }, 150);
  }
  if (!reduce) {
    (function loop() {
      if (!cloud.classList.contains("is-sleep")) blink(Math.random() < .5 ? cookie : cloud);
      setTimeout(loop, rnd(1800, 4200));
    })();
  }

  /* ---------- мелкие эффекты ---------- */
  function retrigger(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function hop() { if (!reduce) retrigger(cookie, "is-hop"); }
  function particle(kind, x, y, extra) {
    var p = document.createElement("i");
    p.className = "pal-fx pal-" + kind;
    p.style.left = x + "px";
    p.style.bottom = y + "px";
    if (extra) for (var k in extra) p.style.setProperty(k, extra[k]);
    stage.appendChild(p);
    setTimeout(function () { p.remove(); }, 2200);
  }
  function heart(x, y) { particle("heart", x, y); }
  function crumbs() {
    var cx = ck.x + cw() * (ck.dir > 0 ? .25 : .75), cy = cookie.offsetHeight * .8;
    for (var i = 0; i < 5; i++) particle("crumb", cx + rnd(-10, 10), cy, { "--dx": rnd(-40, 40) + "px", "--dy": rnd(20, 50) + "px", "--r": rnd(-180, 180) + "deg" });
  }
  function say(text, ms) {
    bubble.textContent = text;
    stage.classList.add("is-talk");
    clearTimeout(bubble._t);
    bubble._t = setTimeout(function () { stage.classList.remove("is-talk"); }, ms || 2400);
  }

  /* ---------- движение ---------- */
  var arrive = null;
  function walkTo(x) {
    x = Math.max(12, Math.min(maxX(cw()), x));
    ck.target = x;
    ck.dir = x >= ck.x ? 1 : -1;
    cookie.classList.add("is-walk");
    return new Promise(function (r) { arrive = r; });
  }
  function cloudTo(x, y, ease) {
    cl.follow = false;
    cl.tx = Math.max(8, Math.min(maxX(clw()) + 4, x));
    cl.ty = y;
    cl.ease = ease || 1.6;
    return new Promise(function (r) {
      (function check() {
        if (Math.abs(cl.x - cl.tx) < 4 && Math.abs(cl.y - cl.ty) < 4) r(); else setTimeout(check, 80);
      })();
    });
  }
  function follow() { cl.follow = true; cl.ease = 1.6; }

  var last = 0;
  function frame(t) {
    var dt = Math.min(50, t - (last || t)) / 1000; last = t;
    if (ck.target !== null) {
      ck.x += ck.dir * ck.speed * dt;
      if ((ck.dir > 0 && ck.x >= ck.target) || (ck.dir < 0 && ck.x <= ck.target)) {
        ck.x = ck.target; ck.target = null;
        cookie.classList.remove("is-walk");
        if (arrive) { var a = arrive; arrive = null; a(); }
      }
    }
    if (cl.follow) {
      cl.tx = Math.max(8, Math.min(maxX(clw()), ck.x + cw() / 2 - clw() / 2 - ck.dir * 70));
      cl.ty = 122;
    }
    var k = 1 - Math.exp(-cl.ease * dt);
    cl.x += (cl.tx - cl.x) * k;
    cl.y += (cl.ty - cl.y) * k;
    render();
    if (looking) lookAt(looking[0], looking[1]);
    requestAnimationFrame(frame);
  }

  /* ---------- не стоять над кнопками ---------- */
  function blocks(el) {
    var r = el.getBoundingClientRect(), hit = false;
    stage.style.visibility = "hidden";
    [[r.left + r.width * .2, r.top + r.height * .3], [r.right - r.width * .2, r.top + r.height * .3],
     [r.left + r.width / 2, r.bottom - 8]].forEach(function (pt) {
      var e = document.elementFromPoint(pt[0], pt[1]);
      if (e && e.closest("a, button, input, select, textarea, iframe, label")) hit = true;
    });
    stage.style.visibility = "";
    return hit;
  }
  async function settle() {
    for (var i = 0; i < 6 && (blocks(cookie) || blocks(cloud)); i++) {
      follow();
      await walkTo(rnd(12, maxX(cw())));
      await wait(700);
    }
  }

  /* ---------- сценки ---------- */
  var scenes = {
    stroll: async function () {
      follow();
      await walkTo(rnd(12, maxX(cw())));
    },
    sprinkles: async function () {
      var x = ck.x + cw() / 2 - clw() / 2;
      await cloudTo(x, 138, 2.2);
      cloud.classList.add("is-rain");
      for (var i = 0; i < 16; i++) {
        particle("drop", cl.x + rnd(clw() * .2, clw() * .8), 130 - rnd(0, 10), { "--rot": rnd(-40, 40) + "deg" });
        if (i === 6) { hop(); }
        await wait(110);
      }
      cloud.classList.remove("is-rain");
      await wait(400);
      hop(); crumbs();
      await wait(600);
      follow();
    },
    hearts: async function () {
      var side = ck.x > window.innerWidth / 2 ? -1 : 1;
      var x = ck.x + (side > 0 ? cw() + 6 : -clw() - 6);
      if (x < 8 || x > maxX(clw())) { side = -side; x = ck.x + (side > 0 ? cw() + 6 : -clw() - 6); }
      await cloudTo(x, 34, 1.4);
      ck.dir = side; render();
      await wait(500);
      heart(ck.x + cw() / 2 + side * cw() * .55, 92);
      cloud.classList.add("is-happy");
      await wait(450);
      hop();
      await wait(1400);
      cloud.classList.remove("is-happy");
      follow();
    },
    hide: async function () {
      await cloudTo(ck.x + cw() / 2 - clw() / 2, 6, 2.4);
      stage.classList.add("is-hiding");
      await wait(1800);
      await cloudTo(cl.x + (ck.x > window.innerWidth / 2 ? -110 : 110), 40, 2);
      stage.classList.remove("is-hiding");
      hop(); crumbs();
      await wait(900);
      follow();
    },
    nap: async function () {
      cl.follow = false; cl.tx = cl.x; cl.ty = 150; cl.ease = .6;
      cloud.classList.add("is-sleep");
      await wait(rnd(2200, 3200));
      var x = cl.x + clw() / 2 - cw() / 2;
      await walkTo(x);
      await wait(300);
      hop();
      await wait(250);
      cloud.classList.remove("is-sleep");
      retrigger(cloud, "is-startle");
      await wait(900);
      follow();
    },
  };
  var order = ["stroll", "stroll", "sprinkles", "stroll", "hearts", "stroll", "hide", "stroll", "nap"];

  var busy = false;
  async function run() {
    while (true) {
      await wait(rnd(5000, 9000));
      if (busy || document.hidden || stage.matches(":hover")) continue;
      busy = true;
      var name = Math.random() < .5 ? order[Math.floor(Math.random() * order.length)] : "stroll";
      try { await scenes[name](); await settle(); } catch (e) {}
      busy = false;
    }
  }

  /* ---------- взаимодействие ---------- */
  var phrases = ["Привет! Я печенька Moji", "Облачко, догоняй!", "Торт к празднику?", "Витрина с 9:00 до 21:00"];
  var pi = 0;
  cookie.querySelector("svg").addEventListener("pointerenter", function () { hop(); });
  cookie.querySelector("svg").addEventListener("click", function () {
    hop(); crumbs(); say(phrases[pi++ % phrases.length]);
  });
  stage.querySelector(".pals-hide").addEventListener("click", function () {
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    stage.classList.add("is-gone");
    setTimeout(function () { stage.remove(); }, 400);
  });
  window.addEventListener("resize", function () {
    ck.x = Math.min(ck.x, Math.max(12, maxX(cw())));
    render();
  });

  if (reduce) return;
  requestAnimationFrame(frame);
  var scrollT;
  window.addEventListener("scroll", function () {
    clearTimeout(scrollT);
    scrollT = setTimeout(function () { if (!busy) { busy = true; settle().then(function () { busy = false; }); } }, 350);
  }, { passive: true });
  if (location.hash === "#pals") window.MOJI_PALS = scenes; // для проверки сценок
  busy = true;
  wait(600).then(settle).then(function () { busy = false; run(); });
})();
