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
  var isDemo = /[?&]scenes\b/.test(location.search);
  try { if (!isDemo && localStorage.getItem(KEY) === "1") return; } catch (e) {}
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // запускаемся, когда страница уже загрузилась и браузер свободен, чтобы не мешать первому скроллу
  function later(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 }); else setTimeout(fn, 1200);
  }
  if (document.readyState === "complete") later(start); else window.addEventListener("load", function () { later(start); });

  function start() {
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
  var size = {};
  function measure() {
    size.cw = cookie.offsetWidth; size.ch = cookie.offsetHeight;
    size.clw = cloud.offsetWidth; size.clh = cloud.offsetHeight;
    size.vw = window.innerWidth; size.vh = window.innerHeight;
  }
  measure();
  function cw() { return size.cw; }
  function clw() { return size.clw; }
  function maxX(w) { return size.vw - w - 12; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var shownDir = 0;
  function render() {
    cookie.style.transform = "translate3d(" + ck.x.toFixed(1) + "px,0,0)";
    cloud.style.transform = "translate3d(" + cl.x.toFixed(1) + "px," + (-cl.y).toFixed(1) + "px,0)";
    if (shownDir !== ck.dir) { shownDir = ck.dir; cookie.style.setProperty("--dir", ck.dir); }
  }
  render();

  /* ---------- глаза следят за курсором ---------- */
  var looking = null;
  // координаты считаем из своего состояния, без чтения раскладки страницы
  function look(g, cx, cy, px, py, k, sx) {
    var dx = px - cx, dy = py - cy;
    var d = Math.max(1, Math.hypot(dx, dy)), m = Math.min(k, d / 25);
    g.style.transform = "translate(" + (dx / d * m * sx).toFixed(1) + "px," + (dy / d * m).toFixed(1) + "px)";
  }
  function lookAt(px, py) {
    look(ckEyes, ck.x + size.cw / 2, size.vh - 6 - size.ch * .65, px, py, 14, ck.dir);
    look(clEyes, cl.x + size.clw / 2, size.vh - cl.y - size.clh / 2, px, py, 16, 1);
  }
  if (!reduce) {
    document.addEventListener("pointermove", function (e) { looking = [e.clientX, e.clientY]; lookDirty = true; kick(); }, { passive: true });
  }
  var lookDirty = false;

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
  function retrigger(el, cls) {
    el.classList.remove(cls);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add(cls); }); });
  }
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
    var cx = ck.x + cw() * (ck.dir > 0 ? .25 : .75), cy = size.ch * .8;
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
    kick();
    return new Promise(function (r) { arrive = r; });
  }
  function cloudTo(x, y, ease) {
    cl.follow = false;
    cl.tx = Math.max(8, Math.min(maxX(clw()) + 4, x));
    cl.ty = y;
    cl.ease = ease || 1.6;
    kick();
    return new Promise(function (r) {
      (function check() {
        if (Math.abs(cl.x - cl.tx) < 4 && Math.abs(cl.y - cl.ty) < 4) r(); else setTimeout(check, 80);
      })();
    });
  }
  function follow() { cl.follow = true; cl.ease = 1.6; kick(); }

  // кадр считается только пока кто-то двигается; в покое цикл засыпает
  var last = 0, ticking = false;
  function kick() {
    if (ticking || reduce) return;
    ticking = true; last = 0;
    requestAnimationFrame(frame);
  }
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
    var moving = ck.target !== null || Math.abs(cl.tx - cl.x) > .3 || Math.abs(cl.ty - cl.y) > .3;
    if (looking && (moving || lookDirty)) { lookAt(looking[0], looking[1]); lookDirty = false; }
    if (moving && !document.hidden) requestAnimationFrame(frame); else ticking = false;
  }

  /* ---------- не стоять над кнопками ---------- */
  // облачко клики не перехватывает, поэтому проверяем только печеньку
  function blockedAt(x) {
    var top = size.vh - 6 - size.ch, hit = false;
    [[x + size.cw * .3, top + size.ch * .35], [x + size.cw * .7, top + size.ch * .35], [x + size.cw * .5, top + size.ch * .9]].forEach(function (pt) {
      var list = document.elementsFromPoint(pt[0], pt[1]);
      for (var i = 0; i < list.length; i++) {
        if (stage.contains(list[i])) continue; // себя пропускаем
        if (list[i].closest("a, button, input, select, textarea, iframe, label")) hit = true;
        break;
      }
    });
    return hit;
  }
  // если стоим над кнопкой или ссылкой — отходим к ближайшему свободному месту, если оно есть
  async function settle() {
    if (isDemo || ck.target !== null || !blockedAt(ck.x)) return;
    var best = null, lim = maxX(cw());
    for (var i = 0; i <= 10; i++) {
      var x = 12 + (lim - 12) * i / 10;
      if (!blockedAt(x) && (best === null || Math.abs(x - ck.x) < Math.abs(best - ck.x))) best = x;
    }
    if (best !== null) { follow(); await walkTo(best); }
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
      cl.follow = false; cl.tx = cl.x; cl.ty = 150; cl.ease = .6; kick();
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
  async function play(name) {
    busy = true;
    try { await scenes[name](); await settle(); } catch (e) {}
    busy = false;
  }
  async function run() {
    while (true) {
      await wait(rnd(5000, 9000));
      if (busy || document.hidden || stage.matches(":hover")) continue;
      await play(Math.random() < .5 ? order[Math.floor(Math.random() * order.length)] : "stroll");
    }
  }
  // показ всех сценок подряд: ссылка с ?scenes, или двойное нажатие на печеньку
  var showList = ["sprinkles", "hearts", "hide", "nap"], showI = 0;
  function nextScene() {
    if (busy) return;
    var name = showList[showI++ % showList.length];
    say(["Посыпка!", "Сердечко", "Прятки", "Тихий час"][showList.indexOf(name)], 1400);
    play(name);
  }
  async function demo() {
    while (true) { await wait(1200); if (!busy && !document.hidden) { nextScene(); await wait(500); while (busy) await wait(200); } }
  }

  /* ---------- взаимодействие ---------- */
  var phrases = ["Привет! Я печенька Moji", "Облачко, догоняй!", "Торт к празднику?", "Витрина с 9:00 до 21:00"];
  var pi = 0;
  cookie.querySelector("svg").addEventListener("pointerenter", function () { hop(); });
  var clickT;
  cookie.querySelector("svg").addEventListener("click", function () {
    // одиночное нажатие — фраза, двойное — следующая сценка
    clearTimeout(clickT);
    clickT = setTimeout(function () { hop(); crumbs(); say(phrases[pi++ % phrases.length]); }, 260);
  });
  cookie.querySelector("svg").addEventListener("dblclick", function (e) {
    e.preventDefault(); clearTimeout(clickT); nextScene();
  });
  stage.querySelector(".pals-hide").addEventListener("click", function () {
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
    stage.classList.add("is-gone");
    setTimeout(function () { stage.remove(); }, 400);
  });
  window.addEventListener("resize", function () {
    measure();
    ck.x = Math.min(ck.x, Math.max(12, maxX(cw())));
    render(); kick();
  });

  if (reduce) return;
  kick();
  var scrollT;
  window.addEventListener("scroll", function () {
    clearTimeout(scrollT);
    scrollT = setTimeout(function () { if (!busy) { busy = true; settle().then(function () { busy = false; }); } }, 350);
  }, { passive: true });
  if (location.hash === "#pals") window.MOJI_PALS = scenes; // для проверки сценок
  busy = true;
  settle().then(function () { busy = false; if (isDemo) demo(); else run(); });
  }
})();
