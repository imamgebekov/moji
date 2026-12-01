/*
  Бенто-коробка Moji в 3D: короткий «рекламный» ролик «заказ упакован».
  MojiBento.mount(el) строит сцену (three.js грузится сам, из assets/js/vendor)
  и возвращает { play(done), reset() }.
  Хореография ~6 с, всё на мягких плавностях, без отскоков:
  торт опускается в коробку, крышка закрывается на петле, атласная лента
  ложится крест-накрест, завязывается бант, садится наклейка с облачком.
  Камера всё это время одним движением облетает коробку и приходит к финальному кадру.
*/
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = 6.2, threeWaiters = null;

  function withThree(cb) {
    if (window.THREE) return cb();
    if (threeWaiters) return threeWaiters.push(cb);
    threeWaiters = [cb];
    var me = document.querySelector('script[src*="bento.js"]');
    var s = document.createElement("script");
    s.src = (me ? me.src.replace(/bento\.js.*$/, "") : "assets/js/") + "vendor/three.min.js";
    s.onload = function () { var w = threeWaiters; threeWaiters = null; w.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }

  /* ---------- плавности: только мягкие ---------- */
  function clamp(u) { return u < 0 ? 0 : u > 1 ? 1 : u; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function sine(u) { return -(Math.cos(Math.PI * u) - 1) / 2; }
  function quart(u) { return u < .5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2; }
  function quint(u) { return u < .5 ? 16 * Math.pow(u, 5) : 1 - Math.pow(-2 * u + 2, 5) / 2; }
  function outQuint(u) { return 1 - Math.pow(1 - u, 5); }
  function outCubic(u) { return 1 - Math.pow(1 - u, 3); }
  function lerp(a, b, u) { return a + (b - a) * u; }

  function canvas(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }

  function build(el, T) {
    var lin = function (hex) { return new T.Color(hex).convertSRGBToLinear(); };
    function tex(c, srgb) { var t = new T.CanvasTexture(c); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }

    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 2.3;   // ACES уводит кобальт в фиолетовый, Рейнхард мягко гасит пересветы
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;   // мягкие студийные тени
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "bt-canvas";
    el.appendChild(renderer.domElement);

    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(26, 1, .1, 60);

    /* ---------- студия: мягкие софтбоксы для отражений ---------- */
    (function () {
      var env = new T.Scene();
      env.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: lin("#b9ad9c"), side: T.BackSide })));
      function panel(w, h, x, y, z, k, col) {
        var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: lin(col || "#ffffff").multiplyScalar(k), side: T.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
      }
      panel(12, 12, 0, 9.5, 0, 1.1);              // большой верхний софтбокс
      panel(5, 8, -9, 3, 5, 3.2, "#fff4e6");       // ключевой, тёплый, слева спереди
      panel(4, 9, 8, 4, -7, 3.6, "#eef2ff");       // контровой, холодный, справа сзади
      panel(6, 3, 6, 1, 8, 1.2);                   // заполняющий
      var pm = new T.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(env, .035).texture;
      pm.dispose();
    })();

    var key = new T.DirectionalLight(lin("#fff8ef"), .7);
    key.position.set(-2.4, 6.5, 3.2); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.radius = 14; key.shadow.blurSamples = 16;
    var kc = key.shadow.camera; kc.left = -3.6; kc.right = 3.6; kc.top = 3.6; kc.bottom = -3.6; kc.near = 2; kc.far = 14;
    scene.add(key);
    var rim = new T.DirectionalLight(lin("#e9efff"), .9); rim.position.set(3.5, 3, -4.5); scene.add(rim);
    scene.add(new T.HemisphereLight(lin("#fffaf3"), lin("#d9ccb7"), .25));

    // тень от ключевого света на полу + мягкая контактная тень под коробкой
    var floor = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ opacity: .09 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    var blob = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), new T.MeshBasicMaterial({
      map: tex(canvas(256, 256, function (x, w) {
        var g = x.createRadialGradient(w / 2, w / 2, w * .16, w / 2, w / 2, w * .5);
        g.addColorStop(0, "rgba(40,28,14,.42)"); g.addColorStop(.55, "rgba(40,28,14,.16)"); g.addColorStop(1, "rgba(40,28,14,0)");
        x.fillStyle = g; x.fillRect(0, 0, w, w);
      })), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .002; scene.add(blob);

    /* ---------- материалы ---------- */
    var grain = tex(canvas(256, 256, function (x, w) {
      var d = x.createImageData(w, w);
      for (var i = 0; i < d.data.length; i += 4) { var v = 128 + (Math.random() - .5) * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0);
    }), false);
    grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(3, 3);
    var paper = new T.MeshStandardMaterial({ color: lin("#f3eee5"), roughness: .82, bumpMap: grain, bumpScale: .0015, envMapIntensity: .5 });
    var paperIn = new T.MeshStandardMaterial({ color: lin("#ece5d9"), roughness: .9, bumpMap: grain, bumpScale: .0015, envMapIntensity: .4 });
    var satin = new T.MeshPhysicalMaterial({ color: lin("#001896"), roughness: .34, metalness: 0, clearcoat: .35, clearcoatRoughness: .28,
      envMapIntensity: .75, side: T.DoubleSide });
    var glossBlue = new T.MeshPhysicalMaterial({ color: lin("#0628c4"), roughness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.2 });
    var creamM = new T.MeshPhysicalMaterial({ color: lin("#fbf6ee"), roughness: .45, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .8 });
    var rasp = new T.MeshPhysicalMaterial({ color: lin("#b0223b"), roughness: .3, clearcoat: 1, clearcoatRoughness: .1 });
    var blueb = new T.MeshPhysicalMaterial({ color: lin("#232a5e"), roughness: .45, clearcoat: .6, clearcoatRoughness: .35 });

    function mesh(g, m, parent) { var o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; (parent || scene).add(o); return o; }
    function rr(w, d, r) {
      var s = new T.Shape(), x = -w / 2, y = -d / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
      s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    }
    function slab(shape, depth, bevel) {      // выдавливание вверх по Y
      var g = new T.ExtrudeGeometry(shape, { depth: depth, curveSegments: 10, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 4 });
      g.rotateX(-Math.PI / 2); return g;
    }

    /* ---------- коробка со скруглёнными углами ---------- */
    var W = 1.5, H = .58, t = .026, R = .11, GAP = .006;
    var base = new T.Group(); scene.add(base);
    mesh(slab(rr(W, W, R), t), paperIn, base);
    var wall = rr(W, W, R); wall.holes.push(rr(W - 2 * t, W - 2 * t, R - t));
    mesh(slab(wall, H), paper, base);
    var label = new T.Mesh(new T.PlaneGeometry(.56, .14), new T.MeshStandardMaterial({ transparent: true, roughness: .8, envMapIntensity: .5 }));
    label.position.set(-.38, .17, W / 2 + .002); base.add(label);

    /* ---------- торт ---------- */
    var cake = new T.Group(); scene.add(cake);
    mesh(new T.CylinderGeometry(.6, .6, .016, 96), new T.MeshPhysicalMaterial({ color: lin("#ffffff"), roughness: .35, clearcoat: .5 }), cake).position.y = .008;
    var CR = .53, CH = .33;
    var topMat = new T.MeshPhysicalMaterial({ roughness: .42, clearcoat: .4, clearcoatRoughness: .35, envMapIntensity: .8 });
    var cakeBody = mesh(new T.CylinderGeometry(CR, CR, CH, 96, 1), [creamM, topMat, creamM], cake);
    cakeBody.position.y = .016 + CH / 2;
    var bead = new T.SphereGeometry(1, 20, 14);
    for (var i = 0; i < 36; i++) {
      var a = i / 36 * Math.PI * 2, b = mesh(bead, glossBlue, cake);
      b.scale.set(.04, .034, .04); b.position.set(Math.cos(a) * (CR - .045), .016 + CH + .01, Math.sin(a) * (CR - .045));
    }
    for (i = 0; i < 32; i++) {
      a = (i + .5) / 32 * Math.PI * 2; b = mesh(bead, creamM, cake);
      b.scale.set(.048, .038, .048); b.position.set(Math.cos(a) * CR, .045, Math.sin(a) * CR);
    }
    [[-.27, -.19, 1], [.29, -.1, 0], [.1, .29, 1], [-.21, .25, 0], [.3, .21, 1], [-.05, -.3, 0]].forEach(function (p) {
      var r = p[2] ? .052 : .042, m = mesh(bead, p[2] ? rasp : blueb, cake);
      m.scale.set(r, r * .92, r); m.position.set(p[0], .016 + CH + r * .62, p[1]);
    });

    /* ---------- крышка на петле вдоль задней стенки ---------- */
    var LW = W + 2 * (t + GAP), LS = .19, LR = R + t + GAP, LB = .006;
    var Y0 = H + .004, YTOP = Y0 + t + LB * 2;
    var hinge = new T.Group(); hinge.position.set(0, Y0, -LW / 2); scene.add(hinge);
    var lid = new T.Group(); lid.position.z = LW / 2; hinge.add(lid);
    mesh(slab(rr(LW - 2 * LB, LW - 2 * LB, LR - LB), t, LB), paper, lid).position.y = LB;
    var skirt = rr(LW, LW, LR); skirt.holes.push(rr(LW - 2 * t, LW - 2 * t, LR - t));
    mesh(slab(skirt, LS), paper, lid).position.y = t + LB * 2 - LS;
    var OPEN = -1.95;

    /* ---------- лента: плоская полоса, которая «ложится» по траектории ---------- */
    function strip(pts, wdir, w, n, mat, parent) {
      var curve = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), false, "centripetal");
      var P = curve.getSpacedPoints(n), pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), idx = [];
      for (var k = 0; k <= n; k++) {
        var d = typeof wdir === "function" ? wdir(k / n) : wdir;
        for (var s2 = 0; s2 < 2; s2++) {
          var j = (k * 2 + s2) * 3, sgn = s2 ? .5 : -.5;
          pos[j] = P[k].x + d.x * w * sgn; pos[j + 1] = P[k].y + d.y * w * sgn; pos[j + 2] = P[k].z + d.z * w * sgn;
          uv[(k * 2 + s2) * 2] = s2; uv[(k * 2 + s2) * 2 + 1] = k / n;
        }
        if (k < n) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
      }
      var g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals(); g.setDrawRange(0, 0);
      var m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m);
      return function (u) { g.setDrawRange(0, Math.round(clamp(u) * n) * 6); m.visible = u > 0; };
    }
    var RW = .15, ribbons = [];
    [0, 1].forEach(function (ax) {
      var lift = .003 + ax * .002, Y = YTOP + lift, eo = LW / 2 + .004, ei = W / 2 + .004;
      [-1, 1].forEach(function (s) {
        var path = [[0, Y, 0], [s * (LW / 2 - .12), Y, 0], [s * (LW / 2 - .02), Y - .004, 0], [s * eo, Y - .03, 0],
          [s * eo, Y - .1, 0], [s * eo, Y0 + t - LS + .02, 0], [s * ei, Y0 + t - LS + .004, 0], [s * ei, Y0 + t - LS - .03, 0], [s * ei, .2, 0], [s * ei, .012, 0]];
        if (ax) path = path.map(function (p) { return [0, p[1], p[0]]; });
        var dir = ax ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1);
        ribbons.push({ ax: ax, set: strip(path, dir, RW, 90, satin) });
      });
    });

    /* ---------- бант из той же ленты ---------- */
    var bow = new T.Group(); bow.position.set(0, YTOP + .008, 0); bow.rotation.y = -.18; scene.add(bow);
    var loops = [], tails = [];
    [-1, 1].forEach(function (s) {
      loops.push(strip([[0, .01, 0], [s * .1, .1, -.02], [s * .26, .16, -.03], [s * .37, .1, -.01], [s * .33, .03, .02], [s * .17, .02, .02], [s * .02, .025, .005]],
        function (u) { return new T.Vector3(s * .12 * Math.sin(u * 6.28), -.28, 1).normalize(); }, .13, 70, satin, bow));
      tails.push(strip([[s * .02, .01, .01], [s * .09, .0, .1], [s * .16, -.004, .22], [s * .2, -.006, .33], [s * .25, -.006, .42]],
        new T.Vector3(1, 0, -s * .55).normalize(), .12, 40, satin, bow));
    });
    var knot = mesh(new T.SphereGeometry(1, 24, 16), satin, bow); knot.scale.set(.075, .052, .085); knot.position.y = .035;

    /* ---------- наклейка с облачком ---------- */
    var stickerMat = new T.MeshPhysicalMaterial({ transparent: true, roughness: .35, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .9 });
    var sticker = new T.Mesh(new T.CircleGeometry(.2, 64), stickerMat);
    sticker.rotation.x = -Math.PI / 2; sticker.position.set(.42, YTOP + .004, .38); sticker.receiveShadow = true; scene.add(sticker);

    /* ---------- надписи и наклейка (после загрузки шрифта и облачка) ---------- */
    var cloudIm = null;
    function paintTexts() {
      label.material.map = tex(canvas(512, 128, function (x, w, h) {
        x.fillStyle = "#012cd3"; x.font = "400 84px Unbounded, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
        if ("letterSpacing" in x) x.letterSpacing = "16px";
        x.fillText("moji", w / 2, h / 2 + 4);
      }));
      var tt = tex(canvas(1024, 1024, function (x, w) {
        var g = x.createRadialGradient(w * .42, w * .38, 10, w / 2, w / 2, w / 2);
        g.addColorStop(0, "#fffdf9"); g.addColorStop(1, "#f2e8d8"); x.fillStyle = g; x.fillRect(0, 0, w, w);
        x.fillStyle = "#012cd3"; x.font = "300 200px Unbounded, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
        x.fillText("moji", w / 2, w / 2 + 10);
      }));
      tt.center.set(.5, .5); tt.rotation = Math.PI; topMat.map = tt;
      stickerMat.map = tex(canvas(512, 512, function (x, w) {
        x.fillStyle = "#012cd3"; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 3, 0, 7); x.fill();
        x.strokeStyle = "rgba(255,255,255,.3)"; x.lineWidth = 4; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 18, 0, 7); x.stroke();
        if (cloudIm) { var cw = w * .64, ch = cw * cloudIm.height / cloudIm.width; x.drawImage(cloudIm, (w - cw) / 2, (w - ch) / 2, cw, ch); }
      }));
      label.material.needsUpdate = topMat.needsUpdate = stickerMat.needsUpdate = true;
      kick(true);
    }

    /* ---------- раскадровка ---------- */
    var target = new T.Vector3();
    function pose(tt, idle) {
      // 0–2.1 с: торт медленно опускается и разворачивается надписью к камере
      var c = quint(seg(tt, 0, 2.1)), drift = 1 - c;
      cake.position.y = lerp(1.5 + Math.sin(idle * 1.1) * .035, t, c);
      cake.rotation.y = lerp(-.7 + Math.sin(idle * .45) * .06, 0, c);
      cake.rotation.x = Math.sin(idle * .8) * .015 * drift;
      // 1.8–3.3 с: крышка закрывается на петле и мягко ложится
      var l = seg(tt, 1.8, 3.3);
      hinge.rotation.x = OPEN * (1 - (l < .7 ? .82 * quart(l / .7) : .82 + .18 * outQuint((l - .7) / .3)));
      // 3.2–4.6 с: лента ложится от центра к краям и стекает по бокам
      ribbons.forEach(function (r) { var a0 = 3.2 + r.ax * .35; r.set(sine(seg(tt, a0, a0 + 1.05))); });
      // 4.4–5.4 с: бант — хвосты, затем петли, затем узелок
      tails.forEach(function (f) { f(sine(seg(tt, 4.4, 4.95))); });
      loops.forEach(function (f, k) { f(sine(seg(tt, 4.6 + k * .12, 5.3 + k * .12))); });
      var kn = outCubic(seg(tt, 5.0, 5.5)); knot.visible = kn > 0; knot.scale.set(.075 * kn + 1e-4, .052 * kn + 1e-4, .085 * kn + 1e-4);
      // 5.2–6.0 с: наклейка опускается и ложится
      var st = seg(tt, 5.2, 6.0), se = outQuint(st);
      sticker.visible = st > 0; stickerMat.opacity = sine(clamp(st * 2));
      sticker.position.y = YTOP + .004 + (1 - se) * .22;
      sticker.rotation.z = -.3 - (1 - se) * .5;
      // камера: одна непрерывная проводка, облёт и наезд к финальному кадру
      var k2 = sine(seg(tt, 0, DUR)), still = tt > 0 ? 0 : 1;
      var az = (40 - 30 * k2) * Math.PI / 180 + Math.sin(idle * .3) * .03 * still;
      var pol = (62 - 16 * k2) * Math.PI / 180;
      var rad = lerp(9.2, 5.7, k2) * (cam.aspect < 1.2 ? 1.22 : 1);
      target.set(0, lerp(1.0, .34, k2), 0);
      cam.position.set(Math.sin(pol) * Math.sin(az) * rad, Math.cos(pol) * rad + target.y, Math.sin(pol) * Math.cos(az) * rad);
      cam.lookAt(target);
    }

    function size() {
      var w = el.clientWidth, h = el.clientHeight || w * .8;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 30 : 26;
      cam.updateProjectionMatrix();
    }

    var T0 = null, playing = false, packed = false, idleT = 0, done = null, vis = true, raf = 0, last = 0;
    function frame(now) {
      raf = 0;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      var tt = 0;
      if (playing) {
        if (T0 === null) T0 = now;
        tt = reduce ? DUR : (now - T0) / 1000;
        if (tt >= DUR) { tt = DUR; playing = false; packed = true; }
      } else if (packed) tt = DUR;
      else idleT += dt;
      pose(tt, idleT);
      renderer.render(scene, cam);
      if (done && tt >= DUR - .5) { var d = done; done = null; d(); }
      if (vis && !packed) raf = requestAnimationFrame(frame);   // финальный кадр стоит, перерисовывать нечего
    }
    function kick(once) { if (!raf && (vis || once)) { last = 0; raf = requestAnimationFrame(frame); } }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }).observe(el);
    window.addEventListener("resize", function () { size(); kick(true); });

    var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("300 100px Unbounded"), document.fonts.load("400 100px Unbounded")]) : Promise.resolve();
    var cloudReady = new Promise(function (res) {
      if (!window.MOJI_ART) return res();
      var im = new Image(); im.onload = function () { cloudIm = im; res(); }; im.onerror = function () { res(); };
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.MOJI_ART.cloud.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
    });
    size(); paintTexts(); pose(0, 0); kick();
    Promise.all([fontsReady, cloudReady]).then(paintTexts, paintTexts);

    return {
      play: function (cb) { T0 = null; playing = true; packed = false; done = cb || null; kick(); },
      reset: function () { T0 = null; playing = false; packed = false; done = null; kick(); },
      still: function (tt) { if (raf) cancelAnimationFrame(raf); raf = 0; playing = false; packed = true; pose(tt, 0); renderer.render(scene, cam); }   // кадр ролика по времени, для проверки
    };
  }

  function mount(el) {
    el.classList.add("bento");
    var api = null, queued = null;
    withThree(function () {
      api = build(el, window.THREE);
      if (queued) { api[queued[0]](queued[1]); queued = null; }
    });
    return {
      play: function (cb) { if (api) api.play(cb); else queued = ["play", cb]; },
      reset: function () { if (api) api.reset(); else queued = ["reset"]; },
      still: function (tt) { if (api) api.still(tt); }
    };
  }
  window.MojiBento = { mount: mount };
})();
