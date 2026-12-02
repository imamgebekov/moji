/*
  Витрина эффектов для первого экрана (effects.html). Черновики: каждый эффект
  самостоятельный и работает только пока его видно на экране.
*/
(function () {
  "use strict";
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- общее ---------- */
  // цикл анимации, который крутится только когда блок на экране
  function loop(el, fn) {
    var on = false, vis = false, last = 0;
    function tick(t) {
      if (!on) return;
      var dt = Math.min(1 / 30, (t - (last || t)) / 1000); last = t;
      fn(dt, t / 1000);
      requestAnimationFrame(tick);
    }
    function upd() {
      var want = vis && !document.hidden;
      if (want && !on) { on = true; last = 0; requestAnimationFrame(tick); }
      if (!want) on = false;
    }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; upd(); }).observe(el);
    document.addEventListener("visibilitychange", upd);
  }
  function canvasOf(stage) {
    var c = stage.querySelector("canvas"), ctx = c.getContext("2d"), s = { c: c, ctx: ctx, w: 0, h: 0 };
    s.fit = function () {
      s.w = stage.clientWidth; s.h = stage.clientHeight;
      c.width = Math.round(s.w * DPR); c.height = Math.round(s.h * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    s.fit();
    return s;
  }
  function pointer(stage, cb) {
    function at(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    stage.addEventListener("pointermove", function (e) { cb("move", at(e)); });
    stage.addEventListener("pointerdown", function (e) { cb("down", at(e)); });
    stage.addEventListener("pointerleave", function () { cb("leave", null); });
    stage.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") cb("leave", null); });
  }
  var logoImg = new Image();
  logoImg.src = "assets/img/logo-mark.svg";
  function onLogo(fn) { if (logoImg.complete && logoImg.naturalWidth) fn(); else logoImg.addEventListener("load", fn); }
  // маска логотипа: где буквы (1) и где пусто (0), в CSS-пикселях
  function logoMask(w, h, box) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"); x.drawImage(logoImg, box[0], box[1], box[2], box[3]);
    var d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
    for (var i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 120 ? 1 : 0;
    return m;
  }
  function logoBox(w, h, wf, cy) {
    var lw = w * wf, lh = lw * 207 / 609;
    return [(w - lw) / 2, h * cy - lh / 2, lw, lh];
  }

  /* ---------- 1. торт в разрезе ---------- */
  (function () {
    var st = document.getElementById("fx-slice"); if (!st) return;
    var svg = st.querySelector("svg"), hole = document.getElementById("slice-hole"), ring = document.getElementById("slice-ring");
    var cur = [200, 170], tgt = [200, 170], r = 0, rt = 0;
    pointer(st, function (k, p) {
      if (!p) { rt = 0; return; }
      var b = svg.getBoundingClientRect(), s = 400 / b.width;
      var sr = st.getBoundingClientRect();
      tgt = [(p[0] + sr.left - b.left) * s, (p[1] + sr.top - b.top) * (300 / b.height)];
      rt = 62;
    });
    loop(st, function (dt) {
      var k = 1 - Math.exp(-dt * 14);
      cur[0] += (tgt[0] - cur[0]) * k; cur[1] += (tgt[1] - cur[1]) * k;
      r += (rt - r) * (1 - Math.exp(-dt * 9));
      hole.setAttribute("cx", cur[0].toFixed(1)); hole.setAttribute("cy", cur[1].toFixed(1)); hole.setAttribute("r", r.toFixed(1));
      ring.setAttribute("cx", cur[0].toFixed(1)); ring.setAttribute("cy", cur[1].toFixed(1)); ring.setAttribute("r", r.toFixed(1));
    });
  })();

  /* ---------- 2. глянцевая глазурь ---------- */
  (function () {
    var st = document.getElementById("fx-glaze"); if (!st) return;
    // фильтр: размытие + порог = «липкие» капли, сверху блик от света
    var defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
    defs.innerHTML = '<filter id="fx-glaze-filter" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/>' +
      '<feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" result="goo"/>' +
      '<feGaussianBlur in="goo" stdDeviation="3.5" result="gb"/>' +
      '<feSpecularLighting in="gb" surfaceScale="6" specularConstant="1.1" specularExponent="28" lighting-color="#ffffff" result="sp">' +
      '<fePointLight x="80" y="-120" z="260"/></feSpecularLighting>' +
      '<feComposite in="sp" in2="goo" operator="in" result="spi"/>' +
      '<feComposite in="goo" in2="spi" operator="arithmetic" k1="0" k2="1" k3=".75" k4="0"/></filter>';
    document.body.appendChild(defs);
    var cv = canvasOf(st), drips = [], blobs = [], box, mask, edges = [];
    function setup() {
      cv.fit(); box = logoBox(cv.w, cv.h, .78, .36);
      mask = logoMask(cv.w, cv.h, box);
      edges = [];
      // точки нижнего края букв, откуда будет стекать глазурь
      for (var x = Math.ceil(box[0]); x < box[0] + box[2]; x += 6) {
        for (var y = Math.floor(box[1] + box[3]); y > box[1]; y--) if (mask[y * cv.w + x]) { edges.push([x, y]); break; }
      }
      drips = [];
      for (var i = 0; i < 9; i++) newDrip(true);
    }
    function newDrip(rnd) {
      var e = edges[Math.floor(Math.random() * edges.length)]; if (!e) return;
      drips.push({ x: e[0], y: e[1] - 4, len: rnd ? Math.random() * 40 : 0, max: 40 + Math.random() * 90, sp: 6 + Math.random() * 12, w: 5 + Math.random() * 3 });
    }
    var lastP = null;
    pointer(st, function (k, p) {
      if (!p) { lastP = null; return; }
      if (lastP) {
        var d = Math.hypot(p[0] - lastP[0], p[1] - lastP[1]), n = Math.min(6, Math.ceil(d / 8));
        for (var i = 0; i < n; i++) {
          var t = (i + 1) / n;
          blobs.push({ x: lastP[0] + (p[0] - lastP[0]) * t, y: lastP[1] + (p[1] - lastP[1]) * t, r: 9 + Math.random() * 5, life: 1 });
        }
      }
      lastP = p;
    });
    onLogo(setup);
    window.addEventListener("resize", function () { onLogo(setup); });
    loop(st, function (dt) {
      if (!mask) return;
      var x = cv.ctx; x.clearRect(0, 0, cv.w, cv.h);
      x.drawImage(logoImg, box[0], box[1], box[2], box[3]);
      x.fillStyle = "#012cd3";
      for (var i = drips.length - 1; i >= 0; i--) {
        var d = drips[i];
        if (d.drop) {               // оторвавшаяся капля падает
          d.vy += 600 * dt; d.dy += d.vy * dt;
          x.beginPath(); x.arc(d.x, d.y + d.dy, d.w * 1.2, 0, 7); x.fill();
          if (d.y + d.dy > cv.h + 20) { drips.splice(i, 1); newDrip(false); }
          continue;
        }
        d.len += d.sp * dt * (1 - d.len / (d.max * 1.15));
        // тонкая струйка с каплей на конце
        for (var s = 0; s <= d.len; s += 4) { x.beginPath(); x.arc(d.x, d.y + s, d.w * (1 - s / (d.max * 2.2)), 0, 7); x.fill(); }
        x.beginPath(); x.arc(d.x, d.y + d.len, d.w * 1.25, 0, 7); x.fill();
        if (d.len > d.max) { drips.push({ x: d.x, y: d.y + d.len, dy: 0, vy: 0, w: d.w, drop: true }); d.len = d.max * .35; d.max = 40 + Math.random() * 90; }
      }
      for (var j = blobs.length - 1; j >= 0; j--) {
        var b = blobs[j]; b.life -= dt * .45; b.y += 14 * dt;
        if (b.life <= 0) { blobs.splice(j, 1); continue; }
        x.beginPath(); x.arc(b.x, b.y, b.r * Math.min(1, b.life * 1.6), 0, 7); x.fill();
      }
    });
  })();

  /* ---------- 3. логотип из взбитых сливок ---------- */
  // Буквы выложены «розочками» из кондитерского мешка со звёздной насадкой.
  // При первом показе их отсаживают слева направо, курсор продавливает крем,
  // он пружинит обратно; изредка по буквам пробегает блик.
  (function () {
    var st = document.getElementById("fx-cream"); if (!st) return;
    var cv = canvasOf(st), dots = [], R = 3.4, ptr = null, T0 = -1, SPR = [], SH = null, GL = null;
    var awake = 1, tail = 0, glint = { at: 3.2 };
    function rosette(r, rot) {
      var s = Math.ceil(r * 2.3 * DPR) + 2, c = document.createElement("canvas"); c.width = c.height = s;
      var x = c.getContext("2d"), m = s / 2, rr = r * DPR;
      var g = x.createRadialGradient(m - rr * .4, m - rr * .5, rr * .05, m, m, rr * 1.05);
      g.addColorStop(0, "#ffffff"); g.addColorStop(.45, "#fdf8ef"); g.addColorStop(.85, "#eadcc6"); g.addColorStop(1, "#d6c3a6");
      x.fillStyle = g; x.beginPath();
      for (var i = 0; i <= 64; i++) {           // край в мелкую волну, как от звёздной насадки
        var a = i / 64 * 6.2832, k = rr * (1 + .07 * Math.cos(a * 8 + rot));
        x[i ? "lineTo" : "moveTo"](m + Math.cos(a) * k, m + Math.sin(a) * k);
      }
      x.fill();
      x.lineCap = "round";
      for (var j = 0; j < 8; j++) {             // закрученные рёбрышки
        var a0 = rot + j * .785;
        for (var pass = 0; pass < 2; pass++) {
          x.beginPath();
          for (var q = 0; q <= 12; q++) {
            var u = .12 + q / 12 * .85, ang = a0 + u * 1.5 + (pass ? .16 : 0);
            x[q ? "lineTo" : "moveTo"](m + Math.cos(ang) * rr * u, m + Math.sin(ang) * rr * u);
          }
          x.strokeStyle = pass ? "rgba(255,255,255,.75)" : "rgba(150,122,86,.28)";
          x.lineWidth = rr * (pass ? .09 : .13); x.stroke();
        }
      }
      var h = x.createRadialGradient(m - rr * .25, m - rr * .3, 0, m - rr * .25, m - rr * .3, rr * .35);
      h.addColorStop(0, "rgba(255,255,255,.95)"); h.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = h; x.fillRect(0, 0, s, s);
      return c;
    }
    function blob(r, inner, outer) {
      var s = Math.ceil(r * 2 * DPR) + 2, c = document.createElement("canvas"); c.width = c.height = s;
      var x = c.getContext("2d"), m = s / 2, g = x.createRadialGradient(m, m, 0, m, m, r * DPR);
      g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, s, s);
      return c;
    }
    function setup() {
      cv.fit();
      R = Math.max(3.6, Math.min(7, cv.w / 95));
      SPR = []; for (var v = 0; v < 5; v++) SPR.push(rosette(R * 1.22, v * 1.26));
      SH = blob(R * 1.7, "rgba(0,12,70,.42)", "rgba(0,12,70,0)");
      GL = blob(R * 1.4, "rgba(255,255,255,.9)", "rgba(255,255,255,0)");
      var box = logoBox(cv.w, cv.h, .84, .5), m = logoMask(cv.w, cv.h, box), step = R * 1.55, row = 0;
      dots = [];
      for (var y = box[1]; y < box[1] + box[3]; y += step * .87, row++) {
        for (var x = box[0] + (row % 2 ? step / 2 : 0); x < box[0] + box[2]; x += step) {
          var jx = x + (Math.random() - .5) * R * .35, jy = y + (Math.random() - .5) * R * .35;
          var xi = Math.round(jx), yi = Math.round(jy);
          if (xi < 0 || yi < 0 || xi >= cv.w || yi >= cv.h || !m[yi * cv.w + xi]) continue;
          dots.push({ hx: jx, hy: jy, x: jx, y: jy, vx: 0, vy: 0, z: 1, vz: 0, k: (Math.random() * 5) | 0,
            sc: .9 + Math.random() * .22, d: (jx - box[0]) / box[2] * 1.5 + Math.random() * .18 });
        }
      }
      dots.sort(function (a, b) { return a.hy - b.hy; });   // нижние ряды ложатся поверх верхних
      if (reduce) T0 = -99;
      awake = 1;
    }
    function ease(u) { if (u <= 0) return 0; if (u >= 1) return 1; var c = 2.2; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
    pointer(st, function (k, p) { ptr = p; awake = 1; });
    st.addEventListener("dblclick", function () { T0 = -1; awake = 1; });   // отсадить заново
    onLogo(setup);
    window.addEventListener("resize", function () { onLogo(setup); });
    loop(st, function (dt, t) {
      if (!dots.length) return;
      if (T0 === -1) T0 = t;
      var age = t - T0, piping = age < 2.2;
      var gl = !reduce && t > glint.at && t < glint.at + 1.3;
      if (!awake && !piping && !gl && !tail) { if (t > glint.at + 1.3) glint.at = t + 5 + Math.random() * 3; return; }
      var x = cv.ctx, RR = Math.max(40, cv.w * .1), moving = 0;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i], ax = (d.hx - d.x) * 150, ay = (d.hy - d.y) * 150, zt = 1;
        if (ptr) {
          var dx = d.x - ptr[0], dy = d.y - ptr[1], dist = Math.hypot(dx, dy);
          if (dist < RR) {
            var f = 1 - dist / RR; f *= f * (3 - 2 * f);
            ax += dx / (dist + .1) * f * 1300; ay += dy / (dist + .1) * f * 1300;
            zt = 1 - f * .6;
          }
        }
        d.vx = (d.vx + ax * dt) * Math.exp(-dt * 7); d.vy = (d.vy + ay * dt) * Math.exp(-dt * 7);
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.vz = (d.vz + (zt - d.z) * 260 * dt) * Math.exp(-dt * 11); d.z += d.vz * dt;   // крем пружинит
        moving += Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.vz) * 40 + Math.abs(d.z - zt) * 40;
      }
      x.clearRect(0, 0, cv.w, cv.h);
      var sw = SH.width / DPR, sz = SPR[0].width / DPR, ox = R * .35, oy = R * .7, band = cv.w * .12;
      var gx = gl ? (t - glint.at) / 1.3 * (cv.w + cv.h + band * 2) - band : 0;
      for (var pass = 0; pass < 2; pass++) {
        for (var j = 0; j < dots.length; j++) {
          var q = dots[j], e = piping ? ease((age - q.d) / .45) : 1;
          if (e <= 0) continue;
          var s = q.sc * Math.max(.2, q.z) * e;
          if (pass === 0) {
            var ss = sw * s; x.globalAlpha = Math.min(1, e) * (.5 + .5 * q.z);
            x.drawImage(SH, q.x + ox * q.z - ss / 2, q.y + oy * q.z - ss / 2, ss, ss);
          } else {
            var sp = sz * s, lift = (1 - e) * R * 2.5;
            x.globalAlpha = 1;
            x.drawImage(SPR[q.k], q.x - sp / 2, q.y - sp / 2 - lift, sp, sp);
            if (gl) {
              var g = 1 - Math.abs(q.x + q.y * .6 - gx) / band;
              if (g > 0) { x.globalAlpha = g * g * .8; var gs = GL.width / DPR * s; x.drawImage(GL, q.x - gs / 2 - R * .3, q.y - gs / 2 - R * .3, gs, gs); }
            }
          }
        }
      }
      x.globalAlpha = 1;
      awake = (ptr || moving > dots.length * .02) ? 1 : 0;
      tail = (piping || gl) ? 1 : 0;   // после отсадки и блика нужен ещё один чистый кадр
    });
  })();

  /* ---------- 4. ягоды на тарелке ---------- */
  (function () {
    var st = document.getElementById("fx-berries"); if (!st) return;
    var cv = canvasOf(st), berries = [], plate, ptr = null, sprites = {};
    function sprite(kind, r) {
      var c = document.createElement("canvas"), s = Math.ceil(r * 2 * DPR + 6); c.width = c.height = s;
      var x = c.getContext("2d"), m = s / 2, rr = r * DPR;
      if (kind === "blue") {
        var g = x.createRadialGradient(m - rr * .4, m - rr * .45, rr * .1, m, m, rr);
        g.addColorStop(0, "#6f86d6"); g.addColorStop(.35, "#2c3b86"); g.addColorStop(1, "#141a45");
        x.fillStyle = g; x.beginPath(); x.arc(m, m, rr, 0, 7); x.fill();
        x.fillStyle = "rgba(220,225,255,.25)"; x.beginPath(); x.arc(m, m, rr * .9, 0, 7); x.fill(); // налёт
        x.strokeStyle = "#0d1233"; x.lineWidth = rr * .12; x.beginPath();
        for (var i = 0; i < 5; i++) { var a = i / 5 * 6.28; x.moveTo(m + rr * .3, m - rr * .2); x.lineTo(m + rr * .3 + Math.cos(a) * rr * .22, m - rr * .2 + Math.sin(a) * rr * .22); }
        x.stroke();
      } else {
        x.fillStyle = "#8d1630"; x.beginPath(); x.arc(m, m, rr, 0, 7); x.fill();
        for (var k = 0; k < 3; k++) {
          var n = [1, 7, 13][k], rad = [0, rr * .42, rr * .78][k], pr = rr * [.3, .28, .24][k];
          for (var j = 0; j < n; j++) {
            var b = j / n * 6.28 + k, px = m + Math.cos(b) * rad, py = m + Math.sin(b) * rad;
            var gg = x.createRadialGradient(px - pr * .4, py - pr * .4, pr * .1, px, py, pr);
            gg.addColorStop(0, "#f06a84"); gg.addColorStop(.5, "#c42444"); gg.addColorStop(1, "#7d1229");
            x.fillStyle = gg; x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill();
          }
        }
      }
      return c;
    }
    function setup() {
      cv.fit();
      plate = { x: cv.w / 2, y: cv.h / 2, r: Math.min(cv.w, cv.h) * .44 };
      var br = plate.r * .085;
      sprites.blue = sprite("blue", br); sprites.rasp = sprite("rasp", br * 1.15);
      berries = [];
      for (var i = 0; i < 26; i++) {
        var kind = i % 3 === 0 ? "rasp" : "blue", a = Math.random() * 6.28, d = Math.random() * plate.r * .55;
        berries.push({ kind: kind, r: kind === "rasp" ? br * 1.15 : br, x: plate.x + Math.cos(a) * d, y: plate.y + Math.sin(a) * d, vx: 0, vy: 0, rot: Math.random() * 6.28 });
      }
    }
    pointer(st, function (k, p) { ptr = p; });
    setup();
    window.addEventListener("resize", setup);
    loop(st, function (dt) {
      var x = cv.ctx, P = plate; x.clearRect(0, 0, cv.w, cv.h);
      // тарелка
      x.save();
      x.shadowColor = "rgba(22,20,15,.18)"; x.shadowBlur = 30; x.shadowOffsetY = 14;
      var g = x.createRadialGradient(P.x - P.r * .3, P.y - P.r * .4, P.r * .1, P.x, P.y, P.r * 1.05);
      g.addColorStop(0, "#ffffff"); g.addColorStop(.8, "#f4efe7"); g.addColorStop(1, "#ddd3c3");
      x.fillStyle = g; x.beginPath(); x.arc(P.x, P.y, P.r * 1.08, 0, 7); x.fill(); x.restore();
      x.strokeStyle = "rgba(1,44,211,.55)"; x.lineWidth = 1.5; x.beginPath(); x.arc(P.x, P.y, P.r * 1.0, 0, 7); x.stroke();
      x.strokeStyle = "rgba(0,0,0,.05)"; x.lineWidth = 6; x.beginPath(); x.arc(P.x, P.y, P.r * .78, 0, 7); x.stroke();
      var i, j, b;
      for (i = 0; i < berries.length; i++) {
        b = berries[i];
        if (ptr) {
          var dx = b.x - ptr[0], dy = b.y - ptr[1], d = Math.hypot(dx, dy), RR = P.r * .38;
          if (d < RR) { var f = (1 - d / RR) * 2600; b.vx += dx / (d + .1) * f * dt; b.vy += dy / (d + .1) * f * dt; }
        }
        // ягоды скатываются к центру тарелки
        b.vx += (P.x - b.x) * .9 * dt; b.vy += (P.y - b.y) * .9 * dt;
        b.vx *= Math.exp(-dt * 1.6); b.vy *= Math.exp(-dt * 1.6);
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.rot += Math.hypot(b.vx, b.vy) * dt / b.r * Math.sign(b.vx || 1);
        var ox = b.x - P.x, oy = b.y - P.y, od = Math.hypot(ox, oy), lim = P.r * .96 - b.r;
        if (od > lim) {
          var nx = ox / od, ny = oy / od, vn = b.vx * nx + b.vy * ny;
          b.x = P.x + nx * lim; b.y = P.y + ny * lim;
          if (vn > 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; }
        }
      }
      for (i = 0; i < berries.length; i++) for (j = i + 1; j < berries.length; j++) {
        var a = berries[i], c = berries[j], ddx = c.x - a.x, ddy = c.y - a.y, dd = Math.hypot(ddx, ddy), m = a.r + c.r;
        if (dd < m && dd > 0) {
          var o = (m - dd) / 2, ux = ddx / dd, uy = ddy / dd;
          a.x -= ux * o; a.y -= uy * o; c.x += ux * o; c.y += uy * o;
          var rv = (c.vx - a.vx) * ux + (c.vy - a.vy) * uy;
          if (rv < 0) { a.vx += rv * ux * .9; a.vy += rv * uy * .9; c.vx -= rv * ux * .9; c.vy -= rv * uy * .9; }
        }
      }
      for (i = 0; i < berries.length; i++) {
        b = berries[i]; var sp = sprites[b.kind], s = sp.width / DPR;
        x.save(); x.translate(b.x, b.y);
        x.fillStyle = "rgba(22,20,15,.16)"; x.beginPath(); x.ellipse(2, b.r * .6, b.r * .9, b.r * .45, 0, 0, 7); x.fill();
        x.rotate(b.rot); x.drawImage(sp, -s / 2, -s / 2, s, s); x.restore();
      }
    });
  })();

  /* ---------- 5. сахарная пудра ---------- */
  (function () {
    var st = document.getElementById("fx-sugar"); if (!st) return;
    var cv = canvasOf(st), acc = document.createElement("canvas"), ax = acc.getContext("2d");
    var W, H, solid, parts = [], box, lastP = null, idle = 0;
    function setup() {
      cv.fit(); W = Math.round(cv.w); H = Math.round(cv.h);
      acc.width = W * DPR; acc.height = H * DPR; ax.setTransform(DPR, 0, 0, DPR, 0, 0);
      box = logoBox(W, H, .8, .56);
      solid = logoMask(W, H, box);
      for (var x = 0; x < W; x++) solid[(H - 1) * W + x] = 1;
      parts = [];
    }
    function spawn(x, y, n) {
      for (var i = 0; i < n; i++) parts.push({ x: x + (Math.random() - .5) * 26, y: y + (Math.random() - .5) * 6, vy: 20 + Math.random() * 40, vx: (Math.random() - .5) * 14 });
    }
    function free(x, y) { return x >= 0 && x < W && y >= 0 && y < H && !solid[y * W + x]; }
    pointer(st, function (k, p) {
      if (!p) { lastP = null; return; }
      idle = 0;
      if (lastP) spawn(p[0], p[1], Math.min(90, Math.hypot(p[0] - lastP[0], p[1] - lastP[1]) * 2.4));
      else if (k === "down") spawn(p[0], p[1], 30);
      lastP = p;
    });
    st.querySelector(".fx-mini").addEventListener("click", function (e) { e.stopPropagation(); setup(); });
    onLogo(setup);
    window.addEventListener("resize", function () { onLogo(setup); });
    loop(st, function (dt, t) {
      if (!solid) return;
      idle += dt;
      if (idle > 2.5) spawn(W * (.5 + .38 * Math.sin(t * .7)), H * .08, 3); // само сыплется, пока мышь не трогают
      var x = cv.ctx; x.clearRect(0, 0, W, H);
      x.drawImage(logoImg, box[0], box[1], box[2], box[3]);
      x.drawImage(acc, 0, 0, W, H);
      x.fillStyle = "rgba(255,255,255,.9)";
      ax.fillStyle = "rgba(255,255,255,.95)";
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vy = Math.min(140, p.vy + 260 * dt); p.vx *= .98;
        var nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, xi = Math.round(nx), yi = Math.round(ny);
        if (yi >= 0 && !free(xi, yi)) {
          // осыпается вбок, как песок, и ложится
          var sx = Math.round(p.x), sy = Math.max(0, Math.round(p.y));
          for (var k = 0; k < 6; k++) {
            if (free(sx, sy + 1)) sy++;
            else if (free(sx - 1, sy + 1)) { sx--; sy++; }
            else if (free(sx + 1, sy + 1)) { sx++; sy++; }
            else break;
          }
          if (free(sx, sy)) { solid[sy * W + sx] = 1; ax.beginPath(); ax.arc(sx, sy, 1.3, 0, 7); ax.fill(); }
          parts.splice(i, 1); continue;
        }
        p.x = nx; p.y = ny;
        if (p.y > H || p.x < -5 || p.x > W + 5) { parts.splice(i, 1); continue; }
        x.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
    });
  })();

  /* ---------- 6. коробка Moji ---------- */
  (function () {
    var st = document.getElementById("fx-box"); if (!st) return;
    var b3 = st.querySelector(".box3d");
    function size() {
      var W = Math.min(st.clientWidth * .4, st.clientHeight * .5);
      b3.style.setProperty("--W", W + "px"); b3.style.setProperty("--h", W * .5 + "px");
    }
    size(); window.addEventListener("resize", size);
    var sticker = st.querySelector(".box-sticker");
    if (window.MOJI_ART) sticker.innerHTML = window.MOJI_ART.cloud;
    st.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") st.classList.add("is-open"); });
    st.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") st.classList.remove("is-open"); });
    st.addEventListener("click", function () { st.classList.toggle("is-open"); });
  })();

  /* ---------- 7. бенто: упаковка заказа (сама коробка в bento.js) ---------- */
  (function () {
    var st = document.getElementById("fx-bento"); if (!st || !window.MojiBento) return;
    var box = window.MojiBento.mount(st.querySelector(".bento-art")); window.MOJI_BENTO_DEMO = box;
    var btn = document.getElementById("bento-go"), busy = false;
    btn.addEventListener("click", function () {
      if (busy) return;
      if (st.classList.contains("is-done")) {
        st.classList.remove("is-done"); box.reset(); btn.textContent = "Заказать";
        return;
      }
      busy = true; btn.disabled = true;
      box.play(function () { busy = false; btn.disabled = false; st.classList.add("is-done"); btn.textContent = "Ещё раз"; }, { photo: "assets/img/photos/mochi.jpg" });
    });
  })();
})();
