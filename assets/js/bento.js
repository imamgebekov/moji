/*
  Бенто-коробка Moji в 3D: короткий «рекламный» ролик «заказ упакован».
  MojiBento.mount(el) строит сцену (three.js грузится сам, из assets/js/vendor)
  и возвращает { play(done, { photo }), reset() }. photo — фото заказанного десерта:
  оно станет наклейкой-этикеткой на крышке; без него наклейка с облачком.
  Хореография ~6 с, всё на мягких плавностях, без отскоков:
  торт опускается в коробку, крышка закрывается на петле, атласная лента
  ложится крест-накрест, завязывается бант, садится наклейка с облачком.
  Камера всё это время одним движением облетает коробку и приходит к финальному кадру.
*/
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = 7.9, threeWaiters = null;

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
    var kc = key.shadow.camera; kc.left = -5; kc.right = 5; kc.top = 5; kc.bottom = -5; kc.near = .5; kc.far = 30;
    scene.add(key);
    var rim = new T.DirectionalLight(lin("#e9efff"), .9); rim.position.set(3.5, 3, -4.5); scene.add(rim);
    scene.add(new T.HemisphereLight(lin("#fffaf3"), lin("#d9ccb7"), .25));

    // тень от ключевого света на полу + мягкая контактная тень под коробкой
    var floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .09 }));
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
    // картон: мелкие волокна и лёгкая неравномерность цвета
    var fibers = tex(canvas(512, 512, function (x, w) {
      x.fillStyle = "#fbfaf7"; x.fillRect(0, 0, w, w);
      for (var i = 0; i < 2600; i++) {
        var px = Math.random() * w, py = Math.random() * w, an = Math.random() * 6.28, ln = 3 + Math.random() * 10, c = Math.random() < .5 ? 228 : 255;
        x.strokeStyle = "rgba(" + c + "," + (c - 4) + "," + (c - 12) + "," + (.18 + Math.random() * .25) + ")"; x.lineWidth = .6 + Math.random() * .8;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * ln, py + Math.sin(an) * ln); x.stroke();
      }
    }));
    fibers.wrapS = fibers.wrapT = T.RepeatWrapping; fibers.repeat.set(2, 2);
    var paper = new T.MeshStandardMaterial({ color: lin("#f3eee5"), map: fibers, roughness: .84, bumpMap: grain, bumpScale: .0025, envMapIntensity: .5 });
    var paperIn = new T.MeshStandardMaterial({ color: lin("#ece5d9"), map: fibers, roughness: .9, bumpMap: grain, bumpScale: .0025, envMapIntensity: .4 });
    // атлас: тонкое продольное плетение и плотная кромка по краям ленты
    var weave = tex(canvas(256, 8, function (x, w, h) {
      for (var u = 0; u < w; u++) {
        var e = Math.min(u, w - 1 - u) / w, v = 236 + Math.sin(u * 1.9) * 10 + (Math.random() - .5) * 10;
        if (e < .05) v = 175 + e * 600; else if (e < .07) v = 255;
        x.fillStyle = "rgb(" + (v | 0) + "," + (v | 0) + "," + (v | 0) + ")"; x.fillRect(u, 0, 1, h);
      }
    }));
    var satin = new T.MeshPhysicalMaterial({ color: lin("#0a22a6"), map: weave, roughness: .3, metalness: 0, clearcoat: .4, clearcoatRoughness: .25,
      envMapIntensity: .85, side: T.DoubleSide });
    var glossBlue = new T.MeshPhysicalMaterial({ color: lin("#0628c4"), roughness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.2 });
    var creamM = new T.MeshPhysicalMaterial({ color: lin("#fbf6ee"), roughness: .45, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .8 });
    var rasp = new T.MeshPhysicalMaterial({ color: lin("#b3203c"), roughness: .28, clearcoat: 1, clearcoatRoughness: .12 });
    var blueb = new T.MeshPhysicalMaterial({ color: lin("#3a4475"), roughness: .75, clearcoat: .15, clearcoatRoughness: .6 });   // голубика с восковым налётом
    var mint = new T.MeshPhysicalMaterial({ color: lin("#4d8a44"), roughness: .4, clearcoat: .6, clearcoatRoughness: .2, side: T.DoubleSide });
    // крем на боках торта, разглаженный шпателем: горизонтальные мазки
    var smear = tex(canvas(512, 128, function (x, w, h) {
      x.fillStyle = "#808080"; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 160; i++) { var y = Math.random() * h, c = 110 + Math.random() * 40; x.fillStyle = "rgba(" + c + "," + c + "," + c + ",.35)"; x.fillRect(Math.random() * w - 60, y, 60 + Math.random() * 240, .7 + Math.random() * 1.5); }
    }), false);
    creamM.bumpMap = smear; creamM.bumpScale = .004;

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
    var pack = new T.Group(); scene.add(pack);          // всё, что поднимается вместе с коробкой
    var base = new T.Group(); pack.add(base);
    mesh(slab(rr(W, W, R), t), paperIn, base);
    var wall = rr(W, W, R); wall.holes.push(rr(W - 2 * t, W - 2 * t, R - t));
    mesh(slab(wall, H), paper, base);
    var label = new T.Mesh(new T.PlaneGeometry(.56, .14), new T.MeshStandardMaterial({ transparent: true, roughness: .8, envMapIntensity: .5 }));
    label.position.set(-.38, .17, W / 2 + .002); base.add(label);

    /* ---------- торт ---------- */
    // кружевная салфетка на дне коробки
    var doily = new T.Mesh(new T.CircleGeometry(.69, 96), new T.MeshStandardMaterial({ transparent: true, alphaTest: .4, roughness: .7, side: T.DoubleSide,
      map: tex(canvas(512, 512, function (x, w) {
        var c = w / 2; x.translate(c, c); x.fillStyle = "#ffffff";
        x.beginPath();
        for (var i = 0; i <= 720; i++) { var a = i / 720 * 6.2832, rr2 = c * (.93 + .06 * Math.abs(Math.sin(a * 24))); x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
        x.fill();
        x.globalCompositeOperation = "destination-out";
        for (var ring2 = 0; ring2 < 3; ring2++) {
          var rad2 = c * (.62 + ring2 * .1), cnt = 36 + ring2 * 12;
          for (i = 0; i < cnt; i++) { var b2 = i / cnt * 6.2832; x.beginPath(); x.ellipse(Math.cos(b2) * rad2, Math.sin(b2) * rad2, 4 + ring2 * 1.5, 7 + ring2 * 2, b2, 0, 6.2832); x.fill(); }
        }
      })) }));
    doily.rotation.x = -Math.PI / 2; doily.position.y = t + .002; doily.receiveShadow = true; base.add(doily);

    var cake = new T.Group(); pack.add(cake);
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
    // нижний бордюр ракушками: вытянутые капли крема, каждая чуть наезжает на соседнюю
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), E = new T.Euler();
    var shells = new T.InstancedMesh(bead, creamM, 44); shells.castShadow = shells.receiveShadow = true; cake.add(shells);
    for (i = 0; i < 44; i++) {
      a = i / 44 * Math.PI * 2;
      Q.setFromEuler(E.set(0, -a, .35)); S.set(.034, .032, .062); V.set(Math.cos(a) * (CR + .004), .04, Math.sin(a) * (CR + .004));
      shells.setMatrixAt(i, M4.compose(V, Q, S));
    }
    // малина из костянок (одна инстанс-сетка на все ягоды), голубика с венчиком, листики мяты
    var ber = [[-.27, -.19, 1], [.29, -.1, 0], [.1, .29, 1], [-.21, .25, 0], [.3, .21, 1], [-.05, -.3, 0], [.02, .33, 0]];
    var drup = new T.InstancedMesh(bead, rasp, 3 * 34), di = 0, crowns = new T.TorusGeometry(.012, .004, 6, 10);
    drup.castShadow = true; cake.add(drup);
    var topY = .016 + CH;
    ber.forEach(function (p) {
      if (p[2]) {
        for (var k = 0; k < 34; k++) {             // точки на «напёрстке»: спираль Фибоначчи по полусфере
          var yy = 1 - k / 33 * 1.15, rad = Math.sqrt(Math.max(0, 1 - yy * yy)), th = k * 2.39996;
          V.set(p[0] + Math.cos(th) * rad * .046, topY + .046 + yy * .05, p[1] + Math.sin(th) * rad * .046);
          S.setScalar(.0135); drup.setMatrixAt(di++, M4.compose(V, Q.set(0, 0, 0, 1), S));
        }
      } else {
        var m = mesh(bead, blueb, cake); m.scale.set(.042, .038, .042); m.position.set(p[0], topY + .035, p[1]);
        var cr2 = mesh(crowns, new T.MeshStandardMaterial({ color: lin("#1b1f3a"), roughness: .8 }), cake);
        cr2.rotation.x = -Math.PI / 2; cr2.position.set(p[0], topY + .072, p[1]);
      }
    });
    drup.count = di;
    [[-.33, -.12, .6], [.2, .34, -1.1], [.37, .14, 2.2]].forEach(function (p) {
      var leaf = mesh(bead, mint, cake); leaf.scale.set(.05, .006, .022);
      leaf.position.set(p[0], topY + .028, p[1]); leaf.rotation.set(.25, p[2], .15);
    });

    /* ---------- крышка на петле вдоль задней стенки ---------- */
    var LW = W + 2 * (t + GAP), LS = .19, LR = R + t + GAP, LB = .006;
    var Y0 = H + .004, YTOP = Y0 + t + LB * 2;
    // Как у настоящей коробки-«ракушки»: крышка и дно из одного листа, сгиб вдоль задней стенки.
    // Борта у крышки только спереди и по бокам, сзади борта нет, поэтому при закрытии ничего не пересекается.
    var hinge = new T.Group(); hinge.position.set(0, Y0, -LW / 2); pack.add(hinge);
    var lid = new T.Group(); lid.position.z = LW / 2; hinge.add(lid);
    mesh(slab(rr(LW - 2 * LB, LW - 2 * LB, LR - LB), t, LB), paper, lid).position.y = LB;
    var hw = LW / 2, sk = new T.Shape();              // П-образный борт (в координатах формы +y — это зад коробки)
    var he = hw - LR;                                   // борта кончаются там, где начинается скругление заднего угла
    sk.moveTo(-hw, he); sk.lineTo(-hw, -hw + LR); sk.quadraticCurveTo(-hw, -hw, -hw + LR, -hw);
    sk.lineTo(hw - LR, -hw); sk.quadraticCurveTo(hw, -hw, hw, -hw + LR); sk.lineTo(hw, he);
    sk.lineTo(hw - t, he); sk.lineTo(hw - t, -hw + LR); sk.quadraticCurveTo(hw - t, -hw + t, hw - LR, -hw + t);
    sk.lineTo(-hw + LR, -hw + t); sk.quadraticCurveTo(-hw + t, -hw + t, -hw + t, -hw + LR); sk.lineTo(-hw + t, he); sk.lineTo(-hw, he);
    mesh(slab(sk, LS), paper, lid).position.y = t + LB * 2 - LS;
    // сгиб: полоска картона от задней стенки до линии петли
    mesh(new T.BoxGeometry(LW - 2 * LR, t, LW / 2 - W / 2 + t), paper, pack).position.set(0, H - t / 2 + .004, -(LW / 2 + W / 2) / 2 + t / 2);
    var OPEN = -1.95;

    /* ---------- лента: плоская полоса, которая «ложится» по траектории ---------- */
    function strip(pts, wdir, w, n, mat, parent, cut) {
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
      if (cut) {                               // косой срез конца ленты, как ножницами
        var jn = (n * 2) * 3, jb = ((n - 6) * 2) * 3;
        for (var c3 = 0; c3 < 3; c3++) pos[jn + c3] = pos[jb + c3];
      }
      var g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals(); g.setDrawRange(0, 0);
      var m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m);
      var f = function (u) { g.setDrawRange(0, Math.round(clamp(u) * n) * 6); m.visible = u > 0; }; f.mesh = m; return f;
    }
    // Лента — одна непрерывная полоса. Она идёт от центра крышки к краю, вниз по боку,
    // под дном, вверх по другому боку, через верх к центру, там поворачивает
    // и делает второй виток поперёк. Уложенная часть лежит вплотную к граням,
    // а свободный конец с натяжением тянется к «катушке», которая обходит коробку чуть впереди.
    var RW = .15;
    // точка на скруглённом прямоугольнике вокруг сечения коробки; f — доля пути от центра верха
    function ring(f, sl, lift) {
      var A = LW / 2 + .004 + sl, top = YTOP + lift + sl * .5, bot = -.004 - sl * .4, rc = .018 + sl * .5;
      var hw2 = A - rc, hh = (top - bot) / 2 - rc, cy = (top + bot) / 2, q4 = Math.PI * rc / 2;
      var segs = [hw2, q4, 2 * hh, q4, 2 * hw2, q4, 2 * hh, q4, hw2], L = 0, i2 = 0, an;
      segs.forEach(function (v) { L += v; });
      var d = (((f % 1) + 1) % 1) * L;
      while (i2 < 8 && d > segs[i2]) { d -= segs[i2]; i2++; }
      var q = segs[i2] ? d / segs[i2] : 0;
      if (i2 === 0) return [q * hw2, top];
      if (i2 === 1) { an = Math.PI / 2 - q * Math.PI / 2; return [hw2 + Math.cos(an) * rc, cy + hh + Math.sin(an) * rc]; }
      if (i2 === 2) return [A, cy + hh - q * 2 * hh];
      if (i2 === 3) { an = -q * Math.PI / 2; return [hw2 + Math.cos(an) * rc, cy - hh + Math.sin(an) * rc]; }
      if (i2 === 4) return [hw2 - q * 2 * hw2, bot];
      if (i2 === 5) { an = -Math.PI / 2 - q * Math.PI / 2; return [-hw2 + Math.cos(an) * rc, cy - hh + Math.sin(an) * rc]; }
      if (i2 === 6) return [-A, cy - hh + q * 2 * hh];
      if (i2 === 7) { an = Math.PI - q * Math.PI / 2; return [-hw2 + Math.cos(an) * rc, cy + hh + Math.sin(an) * rc]; }
      return [-hw2 + q * hw2, top];
    }
    function at3(ax, uv) { return ax ? [0, uv[1], uv[0]] : [uv[0], uv[1], 0]; }
    var WN = 260, wrapPos = new Float32Array(WN * 2 * 2 * 3), wrapIdx = [];
    for (var ax = 0; ax < 2; ax++) {
      for (var k = 0; k < WN; k++) {
        var P3 = at3(ax, ring(k / (WN - 1), 0, .003 + ax * .0025)), base3 = (ax * WN + k) * 2;
        for (var e = 0; e < 2; e++) {
          var j = (base3 + e) * 3, w2 = (e ? .5 : -.5) * RW;
          wrapPos[j] = P3[0] + (ax ? w2 : 0); wrapPos[j + 1] = P3[1]; wrapPos[j + 2] = P3[2] + (ax ? 0 : w2);
        }
        if (k < WN - 1) { var v0 = base3; wrapIdx.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2); }
      }
    }
    var wrapG = new T.BufferGeometry();
    var wrapUv = new Float32Array(WN * 2 * 2 * 2);
    for (k = 0; k < WN * 2; k++) { wrapUv[k * 4] = 0; wrapUv[k * 4 + 1] = k / WN; wrapUv[k * 4 + 2] = 1; wrapUv[k * 4 + 3] = k / WN; }
    wrapG.setAttribute("position", new T.BufferAttribute(wrapPos, 3)); wrapG.setAttribute("uv", new T.BufferAttribute(wrapUv, 2)); wrapG.setIndex(wrapIdx); wrapG.computeVertexNormals();
    var wrap = new T.Mesh(wrapG, satin); wrap.castShadow = wrap.receiveShadow = true; pack.add(wrap);
    // свободный конец: несколько сегментов от точки касания к катушке
    var TN = 16, tailPos = new Float32Array((TN + 1) * 6), tailIdx = [];
    for (k = 0; k < TN; k++) tailIdx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    var tailUv = new Float32Array((TN + 1) * 4);
    for (k = 0; k <= TN; k++) { tailUv[k * 4] = 0; tailUv[k * 4 + 1] = k / TN; tailUv[k * 4 + 2] = 1; tailUv[k * 4 + 3] = k / TN; }
    var tailG = new T.BufferGeometry(); tailG.setAttribute("position", new T.BufferAttribute(tailPos, 3)); tailG.setAttribute("uv", new T.BufferAttribute(tailUv, 2)); tailG.setIndex(tailIdx);
    var fade = new T.CanvasTexture(canvas(4, 64, function (x, w, h) {   // конец ленты растворяется, будто уходит к катушке за кадром
      var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#fff"); g.addColorStop(.45, "#fff"); g.addColorStop(1, "#000");
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }));
    fade.flipY = false;
    var tailMat = satin.clone(); tailMat.transparent = true; tailMat.alphaMap = fade; tailMat.depthWrite = false;
    var freeEnd = new T.Mesh(tailG, tailMat); pack.add(freeEnd);
    function wind(p) {                     // p: 0 — ленты нет, 1 — оба витка уложены
      var w = clamp(p) * 2, ax2 = w < 1 ? 0 : 1, f = ax2 ? w - 1 : w;
      if (p >= 1) { ax2 = 1; f = 1; }
      var laid = ax2 * (WN - 1) + Math.floor(f * (WN - 1));
      wrapG.setDrawRange(0, Math.max(0, laid - ax2) * 6);
      wrap.visible = p > 0;
      var reach = (1 - sine(clamp((p - .9) / .1))) * (p > 0 ? 1 : 0);   // в конце катушка подходит вплотную
      freeEnd.visible = reach > .01;
      if (!freeEnd.visible) return;
      var lift = .003 + ax2 * .0025, a0 = at3(ax2, ring(f, 0, lift)), a1 = at3(ax2, ring(f + .1 * reach, .55 * reach, lift));
      for (var k = 0; k <= TN; k++) {
        var u = k / TN, sag = Math.sin(u * Math.PI) * .03 * reach;
        var x = lerp(a0[0], a1[0], u), y = lerp(a0[1], a1[1], u) - sag, z = lerp(a0[2], a1[2], u);
        for (var e = 0; e < 2; e++) {
          var j = (k * 2 + e) * 3, w2 = (e ? .5 : -.5) * RW;
          tailPos[j] = x + (ax2 ? w2 : 0); tailPos[j + 1] = y; tailPos[j + 2] = z + (ax2 ? 0 : w2);
        }
      }
      tailG.attributes.position.needsUpdate = true; tailG.computeVertexNormals(); tailG.computeBoundingSphere();
    }

    /* ---------- бант из той же ленты ---------- */
    var bow = new T.Group(); bow.position.set(0, YTOP + .008, 0); bow.rotation.y = -.18; pack.add(bow);
    var loops = [], tails = [];
    [-1, 1].forEach(function (s) {
      loops.push(strip([[0, .01, 0], [s * .1, .1, -.02], [s * .26, .16, -.03], [s * .37, .1, -.01], [s * .33, .03, .02], [s * .17, .02, .02], [s * .02, .025, .005]],
        function (u) { return new T.Vector3(s * .12 * Math.sin(u * 6.28), -.28, 1).normalize(); }, .13, 70, satin, bow));
      // внутренние петли поменьше: бант пышнее, со складками
      loops.push(strip([[0, .012, 0], [s * .08, .085, .01], [s * .2, .13, .02], [s * .27, .085, .03], [s * .23, .03, .04], [s * .12, .022, .03], [s * .02, .026, .01]],
        function (u) { return new T.Vector3(-s * .2 * Math.sin(u * 6.28), -.45, 1).normalize(); }, .12, 60, satin, bow));
      tails.push(strip([[s * .02, .01, .01], [s * .09, .0, .1], [s * .16, -.004, .22], [s * .2, -.006, .33], [s * .25, -.006, .42]],
        function (u) { return new T.Vector3(1, Math.sin(u * 5) * .12, -s * .55).normalize(); }, .12, 40, satin, bow, true));
    });
    // узелок — короткий отрезок ленты, туго обёрнутый вокруг середины банта
    var knot = mesh(new T.CylinderGeometry(1, 1, 1, 32, 1, false), satin, bow);
    knot.rotation.set(0, 0, Math.PI / 2); knot.position.y = .04;

    /* ---------- наклейка с облачком ---------- */
    var stickerMat = new T.MeshPhysicalMaterial({ transparent: true, roughness: .35, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .9 });
    var sticker = new T.Mesh(new T.CircleGeometry(.23, 64), stickerMat);
    sticker.rotation.x = -Math.PI / 2; sticker.position.set(.42, YTOP + .004, .38); sticker.receiveShadow = true; pack.add(sticker);

    /* ---------- надписи и наклейка (после загрузки шрифта и облачка) ---------- */
    var cloudIm = null, photoIm = null;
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
        if (photoIm) {                       // наклейка-этикетка с фото заказанного десерта
          x.fillStyle = "#fbf8f2"; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 3, 0, 7); x.fill();
          x.save(); x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 26, 0, 7); x.clip();
          var iw = photoIm.width, ih = photoIm.height, sz = Math.min(iw, ih * .75), cx = iw / 2, cy = ih * .58;
          x.drawImage(photoIm, cx - sz / 2, Math.max(0, cy - sz / 2), sz, sz, 26, 26, w - 52, w - 52); x.restore();
          x.strokeStyle = "#012cd3"; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 14, 0, 7); x.stroke();
          return;
        }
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
      // 3.3–5.6 с: коробку чуть приподнимают, лента надевается и затягивается, коробку ставят обратно
      var up = sine(seg(tt, 3.25, 3.9)) * (1 - sine(seg(tt, 5.6, 6.3)));
      pack.position.y = up * .24;
      blob.scale.setScalar(1 + up * .25); blob.material.opacity = 1 - up * .45;
      var wp = seg(tt, 3.55, 5.75);                      // два витка, каждый плавно разгоняется и тормозит у центра
      wind(wp < .5 ? sine(wp * 2) / 2 : .5 + sine((wp - .5) * 2) / 2);
      // 5.3–6.3 с: бант — хвосты выскальзывают, петли расправляются, узелок затягивается
      var bt = seg(tt, 6.0, 7.0);
      tails.forEach(function (f, k) { var u = sine(seg(bt, 0, .5)); f(1); f.mesh.visible = u > 0; f.mesh.scale.set(Math.max(1e-3, u), 1, Math.max(1e-3, u)); });
      loops.forEach(function (f, k) {
        var side = k < 2 ? 0 : 1, inner = k % 2, u = sine(seg(bt, .15 + side * .1 + inner * .12, .8 + side * .1 + inner * .1)); f(1); f.mesh.visible = u > 0;
        f.mesh.scale.setScalar(Math.max(1e-3, u)); f.mesh.rotation.z = (side ? -1 : 1) * .7 * (1 - u);
      });
      var kn = sine(seg(bt, .45, .9)); knot.visible = kn > 0; knot.scale.set(.045 * kn + 1e-4, .1 * kn + 1e-4, .06 * kn + 1e-4);
      // 6.2–7.0 с: наклейка опускается и ложится
      var st = seg(tt, 6.9, 7.7), se = outQuint(st);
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
      play: function (cb, opts) {
        T0 = null; playing = true; packed = false; done = cb || null;
        var url = opts && opts.photo;
        if (url && (!photoIm || photoIm.dataset.src !== url)) {
          var im = new Image(); im.dataset.src = url;
          im.onload = function () { photoIm = im; paintTexts(); }; im.src = url;
        } else if (!url && photoIm) { photoIm = null; paintTexts(); }
        kick();
      },
      reset: function () { T0 = null; playing = false; packed = false; done = null; kick(); },
      still: function (tt) { if (raf) cancelAnimationFrame(raf); raf = 0; playing = false; packed = true; pose(tt, 0); renderer.render(scene, cam); }   // кадр ролика по времени, для проверки
    };
  }

  function mount(el) {
    el.classList.add("bento");
    var api = null, queued = null;
    withThree(function () {
      api = build(el, window.THREE);
      if (queued) { api[queued[0]](queued[1], queued[2]); queued = null; }
    });
    return {
      play: function (cb, opts) { if (api) api.play(cb, opts); else queued = ["play", cb, opts]; },
      reset: function () { if (api) api.reset(); else queued = ["reset"]; },
      still: function (tt) { if (api) api.still(tt); }
    };
  }
  window.MojiBento = { mount: mount };
})();
