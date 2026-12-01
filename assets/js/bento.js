/*
  Бенто-коробка Moji в 3D: анимация «заказ упакован».
  MojiBento.mount(el) строит сцену (three.js грузится сам, из assets/js/vendor)
  и возвращает { play(done), reset() }.
  play: торт опускается в коробку, падает крышка, лента обматывает коробку,
  завязывается бант, клеится наклейка с облачком, камера плавно облетает.
  Около 3,8 с, потом зовёт done. Облачко берётся из mascot-art.js, если он подключён.
*/
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = 4.1;
  var threeWaiters = null;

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

  /* ---------- плавности ---------- */
  function clamp(u) { return u < 0 ? 0 : u > 1 ? 1 : u; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function inOut(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function out3(u) { return 1 - Math.pow(1 - u, 3); }
  function in2(u) { return u * u; }
  function back(u) { var c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
  function elastic(u) { return u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -9 * u) * Math.sin((u * 10 - .75) * 2.094) + 1; }
  function bump(t, at, len) { var u = (t - at) / len; return u > 0 && u < 1 ? Math.sin(u * Math.PI) * (1 - u) : 0; }

  /* ---------- текстуры ---------- */
  function canvasTex(T, w, h, draw) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4;
    return tx;
  }
  function cloudImage(cb) {
    if (!window.MOJI_ART) return cb(null);
    var s = window.MOJI_ART.cloud.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
    var im = new Image();
    im.onload = function () { cb(im); }; im.onerror = function () { cb(null); };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  }

  function build(el, T) {
    var lin = function (hex) { return new T.Color(hex).convertSRGBToLinear(); };
    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.className = "bt-canvas";

    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(28, 1, .1, 50);

    scene.add(new T.HemisphereLight(lin("#fffaf2"), lin("#cdbb9f"), .75));
    var sun = new T.DirectionalLight(lin("#fff6ea"), 1.55);
    sun.position.set(-1.2, 6, 2.2); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0008; sun.shadow.normalBias = .01;
    var sc = sun.shadow.camera; sc.left = -2.2; sc.right = 2.2; sc.top = 2.2; sc.bottom = -2.2; sc.near = 1; sc.far = 12;
    scene.add(sun);
    var fill = new T.DirectionalLight(lin("#e8eeff"), .35); fill.position.set(3, 2, -1); scene.add(fill);

    var ground = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: .11 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    var paper = new T.MeshStandardMaterial({ color: lin("#f8f3ea"), roughness: .88 });
    var paperIn = new T.MeshStandardMaterial({ color: lin("#efe6d8"), roughness: .95 });
    var blue = new T.MeshStandardMaterial({ color: lin("#012cd3"), roughness: .38, metalness: .05 });
    var satin = new T.MeshPhysicalMaterial({ color: lin("#0126c4"), roughness: .32, metalness: .08, clearcoat: .7, clearcoatRoughness: .22 });   // атласный блеск

    function box(w, h, d, m, x, y, z, parent) {
      var o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z);
      o.castShadow = true; o.receiveShadow = true; (parent || scene).add(o); return o;
    }

    /* коробка */
    var W = 1.5, H = .6, t = .028;
    var base = new T.Group(); scene.add(base);
    box(W, t, W, paperIn, 0, t / 2, 0, base);
    box(W, H, t, paper, 0, H / 2, W / 2 - t / 2, base);
    box(W, H, t, paper, 0, H / 2, -W / 2 + t / 2, base);
    box(t, H, W - 2 * t, paper, W / 2 - t / 2, H / 2, 0, base);
    box(t, H, W - 2 * t, paper, -W / 2 + t / 2, H / 2, 0, base);
    var label = new T.Mesh(new T.PlaneGeometry(.62, .16), new T.MeshStandardMaterial({
      map: canvasTex(T, 512, 132, function (x, w, h) {
        x.fillStyle = "#012cd3"; x.font = "400 92px Unbounded, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
        if ("letterSpacing" in x) x.letterSpacing = "18px";
        x.fillText("moji", w / 2, h / 2 + 4);
      }), transparent: true, roughness: .9 }));
    label.position.set(-.36, .17, W / 2 + .002); base.add(label);

    /* торт на подложке */
    var cake = new T.Group(); scene.add(cake);
    var board = new T.Mesh(new T.CylinderGeometry(.6, .6, .02, 64), new T.MeshStandardMaterial({ color: lin("#fdfcf8"), roughness: .5 }));
    board.position.y = .01; board.receiveShadow = true; board.castShadow = true; cake.add(board);
    var CR = .54, CH = .34;
    var topTex = canvasTex(T, 512, 512, function (x, w) {
      var g = x.createRadialGradient(w * .45, w * .4, 10, w / 2, w / 2, w / 2);
      g.addColorStop(0, "#fffdf8"); g.addColorStop(1, "#f3e9d9"); x.fillStyle = g; x.fillRect(0, 0, w, w);
      x.fillStyle = "#012cd3"; x.font = "300 104px Unbounded, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText("moji", w / 2, w / 2 + 6);
    });
    topTex.center.set(.5, .5); topTex.rotation = Math.PI;
    var side = new T.MeshStandardMaterial({ color: lin("#f9f2e6"), roughness: .75 });
    var cakeBody = new T.Mesh(new T.CylinderGeometry(CR, CR, CH, 72), [side, new T.MeshStandardMaterial({ map: topTex, roughness: .7 }), side]);
    cakeBody.position.y = .02 + CH / 2; cakeBody.castShadow = true; cakeBody.receiveShadow = true; cake.add(cakeBody);
    var bead = new T.SphereGeometry(1, 14, 10), cream = new T.MeshStandardMaterial({ color: lin("#fbf6ee"), roughness: .6 });
    for (var i = 0; i < 34; i++) {                       // синий бордюр сверху
      var a = i / 34 * Math.PI * 2, b = new T.Mesh(bead, blue);
      b.scale.set(.042, .036, .042); b.position.set(Math.cos(a) * (CR - .04), .02 + CH + .012, Math.sin(a) * (CR - .04)); b.castShadow = true; cake.add(b);
    }
    for (i = 0; i < 30; i++) {                           // кремовый бордюр снизу
      a = (i + .5) / 30 * Math.PI * 2; b = new T.Mesh(bead, cream);
      b.scale.set(.05, .04, .05); b.position.set(Math.cos(a) * CR, .045, Math.sin(a) * CR); b.castShadow = true; cake.add(b);
    }
    var rasp = new T.MeshStandardMaterial({ color: lin("#b3283f"), roughness: .5 });
    var blueb = new T.MeshStandardMaterial({ color: lin("#26306e"), roughness: .35 });
    [[-.28, -.2, 1], [.3, -.12, 0], [.12, .3, 1], [-.22, .26, 0], [.3, .2, 1]].forEach(function (p) {
      var m = new T.Mesh(bead, p[2] ? rasp : blueb), r = p[2] ? .055 : .045;
      m.scale.set(r, r * .9, r); m.position.set(p[0], .02 + CH + r * .6, p[1]); m.castShadow = true; cake.add(m);
    });

    /* крышка */
    var LW = W + .05, LS = .2, lidY = H + t / 2 + .004;
    // крышка на петле вдоль задней стенки: hinge вращается, lid сдвинута на полширины вперёд
    var hinge = new T.Group(); hinge.position.set(0, lidY, -LW / 2 + t / 2); scene.add(hinge);
    var lid = new T.Group(); lid.position.z = LW / 2 - t / 2; hinge.add(lid);
    var OPEN = -1.92;
    box(LW, t, LW, paper, 0, 0, 0, lid);
    box(LW, LS, t, paper, 0, -LS / 2, LW / 2 - t / 2, lid);
    box(LW, LS, t, paper, 0, -LS / 2, -LW / 2 + t / 2, lid);
    box(t, LS, LW - 2 * t, paper, LW / 2 - t / 2, -LS / 2, 0, lid);
    box(t, LS, LW - 2 * t, paper, -LW / 2 + t / 2, -LS / 2, 0, lid);

    /* лента: полосы растут от центра крышки к краям и стекают по бокам */
    var RW = .15, RT = .008, rib = [];
    function strip(axis) {
      var tops = [], sides = [];
      for (var s = -1; s <= 1; s += 2) {
        var p = new T.Group(); lid.add(p);
        var m = box(LW / 2 + RT, RT, RW, satin, (LW / 2 + RT) / 2, t / 2 + RT / 2 + (axis ? .001 : 0), 0, p);
        p.rotation.y = axis ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : (s > 0 ? 0 : Math.PI);
        tops.push(p);
        var q = new T.Group(); q.position.set(LW / 2 + RT / 2, t / 2, 0); p.add(q);
        box(RT, LS + t, RW, satin, 0, -(LS + t) / 2, 0, q);
        var lower = box(RT, H - LS + .02, RW, satin, -(LW - W) / 2 + .002, -(LS + t) - (H - LS + .02) / 2 + .01, 0, q);
        sides.push(q);
      }
      rib.push({ tops: tops, sides: sides });
    }
    strip(0); strip(1);

    /* бант */
    var bow = new T.Group(); bow.position.y = t / 2 + RT * 2; lid.add(bow);
    var loopG = new T.TorusGeometry(.15, .045, 16, 48);
    var loops = [], tails = [];
    [-1, 1].forEach(function (s) {
      var lg = new T.Group(); lg.position.set(s * .02, .03, 0); bow.add(lg);
      var l = new T.Mesh(loopG, satin); l.scale.set(1.35, .72, .32);
      l.position.set(s * .17, .07, -.02); l.rotation.set(-.95, s * .2, s * .22); l.castShadow = true; lg.add(l);
      loops.push(lg);
      var tg = new T.Group(); tg.rotation.y = s * -.55; bow.add(tg);
      var tail = box(.3, .01, .1, satin, s * .15, .006, 0, tg); tail.rotation.z = s * .05;
      tg.position.z = .06; tails.push(tg);
    });
    var knot = new T.Mesh(bead, blue); knot.scale.set(.07, .06, .06); knot.position.y = .05; knot.castShadow = true; bow.add(knot);

    /* наклейка с облачком */
    var stickerMat = new T.MeshStandardMaterial({ transparent: true, roughness: .45 });
    var sticker = new T.Mesh(new T.CircleGeometry(.2, 48), stickerMat);
    sticker.rotation.x = -Math.PI / 2; sticker.position.set(.43, t / 2 + .003, .4); lid.add(sticker);
    var stickerSpin = sticker.rotation.z = -.25;
    function drawSticker(im) {
      stickerMat.map = canvasTex(T, 256, 256, function (x, w) {
        x.fillStyle = "#012cd3"; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 2, 0, 7); x.fill();
        x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 3; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 10, 0, 7); x.stroke();
        if (im) { var cw = w * .66, ch = cw * im.height / im.width; x.drawImage(im, (w - cw) / 2, (w - ch) / 2, cw, ch); }
      });
      stickerMat.needsUpdate = true; draw();
    }
    drawSticker(null); cloudImage(function (im) { if (im) drawSticker(im); });
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load("300 100px Unbounded"), document.fonts.load("400 100px Unbounded")]).then(function () {
        label.material.map = canvasTex(T, 512, 132, function (x, w, h) {
          x.fillStyle = "#012cd3"; x.font = "400 92px Unbounded, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
          if ("letterSpacing" in x) x.letterSpacing = "18px";
          x.fillText("moji", w / 2, h / 2 + 4);
        });
        cakeBody.material[1].map = topTex = canvasTex(T, 512, 512, function (x, w) {
          var g = x.createRadialGradient(w * .45, w * .4, 10, w / 2, w / 2, w / 2);
          g.addColorStop(0, "#fffdf8"); g.addColorStop(1, "#f3e9d9"); x.fillStyle = g; x.fillRect(0, 0, w, w);
          x.fillStyle = "#012cd3"; x.font = "300 104px Unbounded, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
          x.fillText("moji", w / 2, w / 2 + 6);
        });
        topTex.center.set(.5, .5); topTex.rotation = Math.PI;
        label.material.needsUpdate = cakeBody.material[1].needsUpdate = true; draw();
      });
    }

    /* ---------- кадр анимации по времени t (с) ---------- */
    var T0 = null, playing = false, idleT = 0, done = null, doneAt = 0;
    var target = new T.Vector3(0, .42, 0);
    function pose(tt, idle) {
      // торт: висит над коробкой, потом опускается внутрь
      var c = inOut(seg(tt, 0, 1.15));
      var hover = 1.3 + Math.sin(idle * 1.6) * .04 * (1 - c);
      cake.position.y = t + (hover - t) * (1 - c);
      cake.rotation.y = -.6 + .6 * out3(seg(tt, 0, 1.15)) + Math.sin(idle * .7) * .08 * (1 - c);
      cake.rotation.z = Math.sin(idle * 1.3) * .02 * (1 - c);
      // крышка: открыта назад, закрывается на петле, мягко садится с отскоком
      var l = seg(tt, 1.15, 2.0);
      var ang = OPEN * (1 - (l < .55 ? .45 * inOut(l / .55) : .45 + .55 * in2((l - .55) / .45)));
      ang += -bump(tt, 2.0, .32) * .09 - bump(tt, 2.3, .22) * .025;   // подпрыгивает от воздуха и садится
      hinge.rotation.x = ang;
      var sq = bump(tt, 1.15, .35) * .05 + bump(tt, 2.0, .4) * .06;
      base.scale.set(1 + sq * .4, 1 - sq, 1 + sq * .4);
      hinge.position.y = lidY * (1 - sq);
      var cs = bump(tt, 1.12, .35);
      cake.scale.set(1 + cs * .03, 1 - cs * .05, 1 + cs * .03);
      // лента
      rib.forEach(function (r, k) {
        var a0 = 2.3 + k * .3, u = inOut(seg(tt, a0, a0 + .34)), v = inOut(seg(tt, a0 + .3, a0 + .62));
        r.tops.forEach(function (p) { p.scale.x = Math.max(.0001, u); p.visible = u > 0; });
        r.sides.forEach(function (q) { q.scale.y = Math.max(.0001, v); q.visible = v > 0; q.scale.x = 1 / Math.max(.0001, u); });
      });
      // бант
      // бант: сначала хвостики, потом петли по очереди, узелок затягивается
      var bw = seg(tt, 3.2, 3.85);
      bow.visible = bw > 0;
      tails.forEach(function (g, k) { var u = out3(seg(bw, 0, .45)); g.scale.set(Math.max(.001, u), 1, 1); });
      loops.forEach(function (g, k) { var u = elastic(seg(bw, .15 + k * .18, .8 + k * .2)); g.scale.set(Math.max(.001, u), Math.max(.001, u), Math.max(.001, u)); g.rotation.z = (1 - u) * (k ? -.8 : .8); });
      var kn = back(seg(bw, .05, .4)); knot.scale.set(.07 * kn + .0001, .06 * kn + .0001, .06 * kn + .0001);
      bow.rotation.y = -.12;
      // наклейка
      var st = seg(tt, 3.55, 3.95);
      sticker.visible = st > 0; stickerMat.opacity = clamp(st * 2.5);
      var ss = 1 + (1 - back(st)) * 1.3; sticker.scale.set(ss, ss, 1);
      sticker.rotation.z = stickerSpin - (1 - out3(st)) * 1.4;
      sticker.position.y = t / 2 + .003 + (1 - out3(st)) * .25;
      // камера: 3/4 сверху, плавно облетает и приближается
      var k2 = inOut(seg(tt, 0, DUR - .2));
      var az = (38 - 22 * k2 + Math.sin(idle * .5) * 3 * (1 - k2)) * Math.PI / 180;
      var pol = (56 - 14 * k2) * Math.PI / 180;
      var rad = 8.3 - 2.3 * k2;
      target.y = .78 - .45 * k2;
      cam.position.set(Math.sin(pol) * Math.sin(az) * rad, Math.cos(pol) * rad + target.y, Math.sin(pol) * Math.cos(az) * rad);
      cam.lookAt(target);
    }

    function size() {
      var w = el.clientWidth, h = el.clientHeight || w * .8;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.fov = cam.aspect < 1 ? 34 : 28;          // на узком экране шире угол
      cam.updateProjectionMatrix();
    }
    function draw() { renderer.render(scene, cam); }

    var vis = true, raf = 0, last = 0;
    function frame(now) {
      raf = 0;
      var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      idleT += dt;
      var tt = 0;
      if (playing) {
        if (T0 === null) T0 = now;
        tt = reduce ? DUR : (now - T0) / 1000;
        if (tt >= DUR) { tt = DUR; playing = false; }
      } else if (T0 !== null) tt = DUR;
      pose(tt, idleT);
      draw();
      if (done && tt >= doneAt) { var d = done; done = null; d(); }
      if (vis && (playing || T0 === null)) raf = requestAnimationFrame(frame);   // в покое после упаковки кадры не нужны
    }
    function kick() { if (!raf && vis) { last = 0; raf = requestAnimationFrame(frame); } }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }).observe(el);
    window.addEventListener("resize", function () { size(); kick(); });
    size(); pose(0, 0); draw(); kick();

    return {
      play: function (cb) { T0 = null; playing = true; done = cb || null; doneAt = DUR - .1; kick(); },
      reset: function () { T0 = null; playing = false; done = null; kick(); }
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
      reset: function () { if (api) api.reset(); else queued = ["reset"]; }
    };
  }
  window.MojiBento = { mount: mount };
})();
