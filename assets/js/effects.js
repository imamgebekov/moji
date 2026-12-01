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
  (function () {
    var st = document.getElementById("fx-cream"); if (!st) return;
    var cv = canvasOf(st), dots = [], sprite, R = 3.4, ptr = null;
    function makeSprite(r) {
      var c = document.createElement("canvas"), s = Math.ceil(r * 2 * DPR + 4); c.width = c.height = s;
      var x = c.getContext("2d"), m = s / 2, rr = r * DPR;
      var g = x.createRadialGradient(m - rr * .35, m - rr * .45, rr * .1, m, m, rr);
      g.addColorStop(0, "#ffffff"); g.addColorStop(.55, "#fbf5ea"); g.addColorStop(1, "#d9cbb4");
      x.fillStyle = g; x.beginPath(); x.arc(m, m, rr, 0, 7); x.fill();
      return c;
    }
    function setup() {
      cv.fit();
      R = Math.max(2.6, cv.w / 150);
      sprite = makeSprite(R * 1.25);
      var box = logoBox(cv.w, cv.h, .84, .5), m = logoMask(cv.w, cv.h, box), step = R * 1.7;
      dots = [];
      for (var y = box[1]; y < box[1] + box[3]; y += step * .87) {
        var row = Math.round((y - box[1]) / (step * .87));
        for (var x = box[0] + (row % 2 ? step / 2 : 0); x < box[0] + box[2]; x += step) {
          var xi = Math.round(x), yi = Math.round(y);
          if (m[yi * cv.w + xi]) dots.push({ hx: x, hy: y, x: x, y: y, vx: 0, vy: 0, z: 1, j: Math.random() * 6.28 });
        }
      }
    }
    pointer(st, function (k, p) { ptr = p; });
    onLogo(setup);
    window.addEventListener("resize", function () { onLogo(setup); });
    loop(st, function (dt, t) {
      var x = cv.ctx; x.clearRect(0, 0, cv.w, cv.h);
      var RR = cv.w * .1, sz = sprite ? sprite.width / DPR : 0;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i], ax = (d.hx - d.x) * 140, ay = (d.hy - d.y) * 140, zt = 1;
        if (ptr) {
          var dx = d.x - ptr[0], dy = d.y - ptr[1], dist = Math.hypot(dx, dy);
          if (dist < RR) {
            var f = 1 - dist / RR;
            ax += dx / (dist + .1) * f * 2600; ay += dy / (dist + .1) * f * 2600;
            zt = 1 - f * .55;          // крем продавливается
          }
        }
        d.vx = (d.vx + ax * dt) * Math.exp(-dt * 9); d.vy = (d.vy + ay * dt) * Math.exp(-dt * 9);
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.z += (zt - d.z) * (1 - Math.exp(-dt * (zt < d.z ? 18 : 6)));
        var s = sz * d.z * (1 + .03 * Math.sin(t * 2 + d.j));
        x.globalAlpha = .75 + .25 * d.z;
        x.drawImage(sprite, d.x - s / 2, d.y - s / 2, s, s);
      }
      x.globalAlpha = 1;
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

  /* ---------- 7. бенто: упаковка заказа ---------- */
  (function () {
    var st = document.getElementById("fx-bento"); if (!st) return;
    var cloud = st.querySelector(".bento-cloud");
    if (window.MOJI_ART) {
      var tmp = document.createElement("div"); tmp.innerHTML = window.MOJI_ART.cloud;
      var src = tmp.firstChild; cloud.setAttribute("viewBox", src.getAttribute("viewBox")); cloud.innerHTML = src.innerHTML;
    }
    var btn = document.getElementById("bento-go");
    btn.addEventListener("click", function () {
      if (st.classList.contains("is-packed")) {
        st.classList.remove("is-packed"); btn.textContent = "Оформить заказ";
        return;
      }
      st.classList.add("is-packed");
      btn.textContent = "Ещё раз";
    });
  })();
})();
