(function () {
  "use strict";

  var C = window.MOJI_CONTACTS || {};
  var MENU = window.MENU || [];
  var CATS = window.CATEGORIES || {};
  var CART_KEY = "moji-cart";

  /* ---------- Иллюстрации (пока нет фотографий) ---------- */
  var ICONS = {
    cake:
      '<ellipse class="s" cx="80" cy="141" rx="60" ry="7"/><rect class="b" x="26" y="128" width="108" height="9" rx="4.5"/>' +
      '<rect class="w o" x="34" y="88" width="92" height="40" rx="8"/><rect class="s" x="36" y="110" width="88" height="7"/>' +
      '<path class="b" d="M34 98v-4q0-8 8-8h76q8 0 8 8v4q-4 9-9 1-5 11-11 1-6 12-12 1-6 9-11 0-6 12-12 1-5 9-10 0-6 12-11 1-5 8-9 0z"/>' +
      '<g class="s o"><circle cx="44" cy="124" r="3.5"/><circle cx="58" cy="124" r="3.5"/><circle cx="72" cy="124" r="3.5"/><circle cx="88" cy="124" r="3.5"/><circle cx="102" cy="124" r="3.5"/><circle cx="116" cy="124" r="3.5"/></g>' +
      '<rect class="w o" x="52" y="54" width="56" height="32" rx="8"/>' +
      '<path class="b" d="M52 64v-2q0-8 8-8h40q8 0 8 8v2q-4 9-8 1-5 11-10 1-5 10-10 0-5 11-10 0-4 9-8-2z"/>' +
      '<path class="ln" d="M70 48q2-10 10-14M90 48q-2-10-10-14"/><circle class="b" cx="70" cy="48" r="7"/><circle class="b" cx="90" cy="48" r="7"/>' +
      '<circle class="w" cx="67.5" cy="45.5" r="2"/><circle class="w" cx="87.5" cy="45.5" r="2"/>',
    tart:
      '<ellipse class="s" cx="80" cy="133" rx="58" ry="7"/><path class="s o" d="M22 92h116l-12 34H34z"/>' +
      '<path class="ln" d="M44 92l-3 34M62 92l-1 34M80 92v34M98 92l1 34M116 92l3 34"/>' +
      '<path class="w o" d="M28 92q0-14 14-16h76q14 2 14 16z"/>' +
      '<path class="s o" d="M80 56q-12-12 2-22 6 12-2 22z"/>' +
      '<circle class="b" cx="52" cy="76" r="12"/><circle class="b" cx="80" cy="70" r="14"/><circle class="b" cx="108" cy="76" r="12"/>' +
      '<g class="w"><circle cx="48" cy="72" r="2"/><circle cx="55" cy="79" r="1.8"/><circle cx="76" cy="65" r="2.2"/><circle cx="85" cy="73" r="2"/><circle cx="104" cy="72" r="2"/><circle cx="111" cy="79" r="1.8"/></g>',
    eclair:
      '<ellipse class="s" cx="80" cy="121" rx="64" ry="7"/><rect class="s o" x="16" y="70" width="128" height="42" rx="21"/>' +
      '<path class="b" d="M18 86q0-16 20-16h84q20 0 20 16-6 7-12 0-6 9-12 0-7 9-14 0-7 9-14 0-7 9-14 0-7 9-14 0-6 9-12 0-6 9-12 0-6 7-12 0z"/>' +
      '<path class="lw" d="M34 80l8-4 8 4 8-4 8 4 8-4 8 4 8-4 8 4 8-4 8 4 8-4 8 4"/><path class="lw" d="M32 102q22 5 44 4"/>',
    cheesecake:
      '<ellipse class="s" cx="80" cy="136" rx="62" ry="7"/><path class="s o" d="M20 94L140 78v40L20 130z"/>' +
      '<path class="b" d="M20 120l120-12v10L20 130z"/><path class="w o" d="M20 94l96-36 24 20z"/>' +
      '<path class="b" d="M58 80q18-12 44-14 8 6 0 12-4 12-8 2-6 14-12 2-6 9-10 0-6 5-14-2z"/>' +
      '<circle class="b" cx="108" cy="56" r="9"/><circle class="w" cx="105" cy="53" r="2.2"/>',
    cup:
      '<ellipse class="s" cx="80" cy="141" rx="40" ry="6"/><path class="w" d="M46 42h68l-8 94H54z"/>' +
      '<path class="s" d="M50 98h60l-3 38H53z"/><path class="b" d="M49 84h62l-1 14H50z"/>' +
      '<g class="b"><circle cx="58" cy="76" r="3.5"/><circle cx="70" cy="72" r="3"/><circle cx="92" cy="74" r="3.5"/><circle cx="104" cy="78" r="3"/></g>' +
      '<rect class="s o" x="58" y="50" width="16" height="16" rx="3" transform="rotate(-12 66 58)"/><rect class="s o" x="80" y="46" width="16" height="16" rx="3" transform="rotate(10 88 54)"/>' +
      '<path class="ln" d="M46 42h68l-8 94H54z"/><path class="ln" d="M100 44l20-30"/><ellipse class="b" cx="121" cy="13" rx="6" ry="9" transform="rotate(34 121 13)"/>',
    croissant:
      '<ellipse class="s" cx="80" cy="129" rx="62" ry="7"/>' +
      '<path class="s o" d="M18 110C26 62 134 62 142 110c-12-10-24-8-28 4-10-18-58-18-68 0-4-12-16-14-28-4z"/>' +
      '<path class="ln" d="M58 76l8 30M80 70v34M102 76l-8 30"/><path class="lw" d="M62 80q18-6 36 0"/>',
    cookie:
      '<ellipse class="s" cx="80" cy="136" rx="50" ry="6"/>' +
      '<path class="s o" d="M80 30c27 0 49 21 48 49s-21 49-48 49-50-21-48-49 21-49 48-49z"/>' +
      '<path class="b" d="M62 58l9 2-2 9-8-2zM92 50l9 3-4 8-7-4zM68 94l9 1-2 9-8-3zM100 86l8 5-6 6-5-6zM82 72l7 3-3 6-6-4zM50 80l7 2-2 7-6-3z"/>',
    roll:
      '<ellipse class="s" cx="80" cy="136" rx="56" ry="7"/><circle class="w o" cx="80" cy="82" r="48"/>' +
      '<path class="sp" d="M80 82c0-6 8-6 8 0 0 11-17 11-17 0 0-16 26-16 26 0 0 21-35 21-35 0 0-26 44-26 44 0 0 31-53 31-53 0"/>' +
      '<circle class="b" cx="66" cy="34" r="7"/><circle class="b" cx="82" cy="30" r="8"/><circle class="b" cx="97" cy="36" r="7"/>',
  };

  var DOILY = "M192.0 100.0A13.1 13.1 0 0 1 188.3 125.9A13.1 13.1 0 0 1 177.4 149.7A13.1 13.1 0 0 1 160.2 169.5A13.1 13.1 0 0 1 138.2 183.7A13.1 13.1 0 0 1 113.1 191.1A13.1 13.1 0 0 1 86.9 191.1A13.1 13.1 0 0 1 61.8 183.7A13.1 13.1 0 0 1 39.8 169.5A13.1 13.1 0 0 1 22.6 149.7A13.1 13.1 0 0 1 11.7 125.9A13.1 13.1 0 0 1 8.0 100.0A13.1 13.1 0 0 1 11.7 74.1A13.1 13.1 0 0 1 22.6 50.3A13.1 13.1 0 0 1 39.8 30.5A13.1 13.1 0 0 1 61.8 16.3A13.1 13.1 0 0 1 86.9 8.9A13.1 13.1 0 0 1 113.1 8.9A13.1 13.1 0 0 1 138.2 16.3A13.1 13.1 0 0 1 160.2 30.5A13.1 13.1 0 0 1 177.4 50.3A13.1 13.1 0 0 1 188.3 74.1A13.1 13.1 0 0 1 192.0 100.0Z";

  function illo(name, cls) {
    return '<svg class="' + (cls || "illo") + '" viewBox="0 0 160 160" aria-hidden="true">' + (ICONS[name] || ICONS.cake) + "</svg>";
  }
  function doily() {
    return '<svg class="doily" viewBox="0 0 200 200" aria-hidden="true"><path d="' + DOILY + '"/><circle cx="100" cy="100" r="70"/></svg>';
  }

  function rub(n) {
    return n.toLocaleString("ru-RU") + " ₽";
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- Корзина ---------- */
  var cart = {};
  try {
    cart = JSON.parse(localStorage.getItem(CART_KEY)) || {};
  } catch (e) {
    cart = {};
  }
  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
  }
  function byId(id) {
    for (var i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i];
    return null;
  }
  function cartLines() {
    return Object.keys(cart)
      .map(function (id) {
        var item = byId(id);
        return item && cart[id] > 0 ? { item: item, qty: cart[id] } : null;
      })
      .filter(Boolean);
  }
  function setQty(id, qty) {
    if (qty <= 0) delete cart[id];
    else cart[id] = Math.min(qty, 99);
    saveCart();
    renderAll();
  }

  function waLink(text) {
    return "https://wa.me/" + C.whatsapp + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  function orderMessage() {
    var lines = cartLines();
    var total = 0;
    var body = lines.map(function (l) {
      total += l.item.price * l.qty;
      return "• " + l.item.name + " — " + l.qty + " " + l.item.unit + " × " + rub(l.item.price);
    });
    var note = document.getElementById("cart-note");
    var extra = note && note.value.trim() ? "\n\nКомментарий: " + note.value.trim() : "";
    return "Здравствуйте! Хочу заказать в Moji:\n" + body.join("\n") + "\n\nИтого примерно: " + rub(total) + extra;
  }

  /* ---------- Карточки ---------- */
  function card(item) {
    var qty = cart[item.id] || 0;
    var visual = item.photo
      ? '<img src="' + esc(item.photo) + '" alt="' + esc(item.name) + '" loading="lazy">'
      : illo(item.icon);
    var control = qty
      ? '<div class="stepper" role="group" aria-label="Количество: ' + esc(item.name) + '">' +
        '<button type="button" data-dec="' + item.id + '" aria-label="Убрать одну">−</button>' +
        '<span aria-live="polite">' + qty + "</span>" +
        '<button type="button" data-inc="' + item.id + '" aria-label="Добавить ещё">+</button></div>'
      : '<button type="button" class="add" data-inc="' + item.id + '">В заказ</button>';
    return (
      '<article class="dish">' +
      '<div class="plate">' + doily() + visual +
      '<span class="tag">' + rub(item.price) + "<small>за " + esc(item.unit) + "</small></span></div>" +
      '<h3 class="dish-name">' + esc(item.name) + "</h3>" +
      '<p class="dish-desc">' + esc(item.desc) + "</p>" +
      '<div class="dish-foot">' + control + "</div></article>"
    );
  }

  /* ---------- Страница меню ---------- */
  var activeCat = "all";
  function renderMenu() {
    var tabs = document.getElementById("menu-tabs");
    var grid = document.getElementById("menu-grid");
    if (!tabs || !grid) return;

    var keys = ["all"].concat(Object.keys(CATS));
    tabs.innerHTML = keys
      .map(function (k) {
        var label = k === "all" ? "Всё меню" : CATS[k];
        return '<button type="button" role="tab" aria-selected="' + (k === activeCat) + '" data-cat="' + k + '">' + label + "</button>";
      })
      .join("");

    var cats = activeCat === "all" ? Object.keys(CATS) : [activeCat];
    grid.innerHTML = cats
      .map(function (k) {
        var items = MENU.filter(function (m) { return m.category === k; });
        if (!items.length) return "";
        return '<section class="menu-group" aria-labelledby="cat-' + k + '"><h2 id="cat-' + k + '">' + CATS[k] +
          '</h2><div class="dishes">' + items.map(card).join("") + "</div></section>";
      })
      .join("");
  }

  function renderShowcase() {
    var el = document.getElementById("showcase");
    if (!el) return;
    el.innerHTML = MENU.filter(function (m) { return m.featured; }).slice(0, 4).map(card).join("");
  }

  /* ---------- Панель заказа ---------- */
  function renderCart() {
    var lines = cartLines();
    var count = lines.reduce(function (s, l) { return s + l.qty; }, 0);
    var total = lines.reduce(function (s, l) { return s + l.qty * l.item.price; }, 0);

    document.querySelectorAll("[data-cart-count]").forEach(function (b) {
      if (+b.textContent < count) {
        b.classList.remove("pop");
        void b.offsetWidth;
        b.classList.add("pop");
      }
      b.textContent = count;
      b.hidden = !count;
    });

    var list = document.getElementById("cart-list");
    if (!list) return;
    if (!lines.length) {
      list.innerHTML =
        illo("cup", "illo cart-empty-art") + '<p class="cart-empty">Здесь пока пусто. Добавьте десерты из меню, и мы соберём сообщение для WhatsApp.</p>' +
        '<a class="btn btn-ghost" href="menu.html">Открыть меню</a>';
    } else {
      list.innerHTML = lines
        .map(function (l) {
          return '<div class="cart-line">' + illo(l.item.icon, "illo cart-illo") +
            '<div><b>' + esc(l.item.name) + "</b><span>" + rub(l.item.price) + " / " + esc(l.item.unit) + "</span></div>" +
            '<div class="stepper"><button type="button" data-dec="' + l.item.id + '" aria-label="Убрать одну">−</button><span>' +
            l.qty + '</span><button type="button" data-inc="' + l.item.id + '" aria-label="Добавить ещё">+</button></div></div>';
        })
        .join("");
    }
    document.getElementById("cart-total").textContent = rub(total);
    var send = document.getElementById("cart-send");
    send.href = lines.length ? waLink(orderMessage()) : "#";
    send.target = "_blank";
    send.rel = "noopener";
    send.classList.toggle("is-disabled", !lines.length);
    send.setAttribute("aria-disabled", String(!lines.length));
  }

  function renderAll() {
    renderShowcase();
    renderMenu();
    renderCart();
  }

  var drawer = document.getElementById("cart");
  var lastFocus = null;
  function openCart() {
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add("is-open"); });
    document.body.classList.add("no-scroll");
    drawer.querySelector(".cart-close").focus();
  }
  function closeCart() {
    if (!drawer) return;
    drawer.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    setTimeout(function () { drawer.hidden = true; }, 250);
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a");
    if (!t) return;
    if (t.dataset.inc) setQty(t.dataset.inc, (cart[t.dataset.inc] || 0) + 1);
    else if (t.dataset.dec) setQty(t.dataset.dec, (cart[t.dataset.dec] || 0) - 1);
    else if (t.dataset.cat) { activeCat = t.dataset.cat; renderMenu(); }
    else if (t.hasAttribute("data-open-cart")) { e.preventDefault(); openCart(); }
    else if (t.hasAttribute("data-close-cart")) closeCart();
    else if (t.id === "cart-send") {
      if (!cartLines().length) e.preventDefault();
    } else if (t.classList.contains("nav-toggle")) {
      var open = document.body.classList.toggle("nav-open");
      t.setAttribute("aria-expanded", String(open));
    }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "cart-note") renderCart();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer && !drawer.hidden) closeCart();
  });

  /* ---------- Контакты из одного места ---------- */
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa"));
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-phone]").forEach(function (a) {
    a.href = "tel:+" + C.whatsapp;
    a.textContent = C.phoneDisplay;
  });

  /* Иллюстрации в статичной разметке */
  document.querySelectorAll("[data-illo]").forEach(function (el) {
    el.innerHTML = illo(el.getAttribute("data-illo"));
  });

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();


  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Десерт «летит» в корзину ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest(".add");
    if (!t || reduceMotion) return;
    var art = t.closest(".dish") && t.closest(".dish").querySelector(".plate .illo");
    var target = document.querySelector(".cart-btn");
    if (!art || !target) return;
    var a = art.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    var ghost = art.cloneNode(true);
    ghost.classList.add("flyer");
    ghost.style.cssText = "position:fixed;z-index:90;pointer-events:none;left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px";
    document.body.appendChild(ghost);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2);
    var dy = b.top + b.height / 2 - (a.top + a.height / 2);
    var anim = ghost.animate(
      [
        { transform: "translate(0,0) scale(1) rotate(0)" },
        { transform: "translate(" + dx * 0.5 + "px," + (dy * 0.5 - 120) + "px) scale(.6) rotate(-20deg)", offset: 0.5 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(.12) rotate(-40deg)", opacity: 0.6 },
      ],
      { duration: 700, easing: "cubic-bezier(.5,0,.6,1)" }
    );
    anim.onfinish = function () { ghost.remove(); };
  }, true);

  /* ---------- Логотип: буквы-желе ---------- */
  document.querySelectorAll(".jelly-logo .letter").forEach(function (l) {
    function wobble() {
      l.classList.remove("wobble");
      void l.getBoundingClientRect();
      l.classList.add("wobble");
    }
    l.addEventListener("pointerenter", wobble);
    l.addEventListener("click", wobble);
  });

  /* ---------- Мягкий курсор-капля на главном экране ---------- */
  var blob = document.querySelector(".cursor-blob");
  if (blob && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    var hero = blob.parentElement;
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function loop() {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      blob.style.transform = "translate(" + x + "px," + y + "px)";
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    }
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      blob.classList.add("on");
      blob.classList.toggle("big", !!e.target.closest("a, button, .letter"));
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener("pointerleave", function () { blob.classList.remove("on"); });
  }

  /* ---------- Витрина: день недели ---------- */
  var dayEl = document.getElementById("today");
  if (dayEl) {
    var days = ["воскресенье", "понедельник", "вторник", "среду", "четверг", "пятницу", "субботу"];
    dayEl.textContent = "в " + days[new Date().getDay()];
    if (new Date().getDay() === 2) dayEl.textContent = "во вторник";
  }

  /* ---------- Конструктор торта ---------- */
  var CB = window.CAKE_BUILDER;
  var builder = document.getElementById("builder");
  if (builder && CB) {
    var state = { sponge: CB.sponges[0].id, cream: CB.creams[0].id, decor: CB.decors[0].id, weight: CB.weights[1], tiers: 1, text: "" };
    var TONES = { light: ["#ffffff", "#012cd3"], sky: ["#c9d3ff", "#012cd3"], deep: ["#0a1a8f", "#ffffff"] };

    function pick(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }

    function tier(x, y, w, h, sponge, cream) {
      var sp = TONES[sponge.tone], cr = TONES[cream.tone];
      var n = Math.max(5, Math.round(w / 22));
      var seg = w / n;
      var drips = '<path d="M' + x + " " + (y + 4);
      for (var i = 0; i < n; i++) {
        var depth = 14 + ((i * 5 + 3) % 4) * 7;
        drips += "c0 " + depth * 1.3 + " " + seg + " " + depth * 1.3 + " " + seg + " 0";
      }
      drips += "V" + (y - 4) + "H" + x + 'Z" fill="' + cr[0] + '" stroke="#012cd3" stroke-width="3.5" stroke-linejoin="round"/>';
      var crumbs = "";
      for (var c = 0; c < 9; c++) {
        crumbs += '<circle cx="' + (x + 14 + ((c * 37) % (w - 28))) + '" cy="' + (y + h * 0.45 + ((c * 23) % (h * 0.45))) + '" r="2.4" fill="' + sp[1] + '" opacity=".35"/>';
      }
      var layers = "";
      for (var k = 1; k < 3; k++) {
        layers += '<rect x="' + x + '" y="' + (y + (h * k) / 3 - 3) + '" width="' + w + '" height="6" fill="' + cr[0] + '"/>';
      }
      return (
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' + sp[0] + '" stroke="#012cd3" stroke-width="4"/>' +
        layers + crumbs + drips +
        '<rect x="' + x + '" y="' + (y - 6) + '" width="' + w + '" height="16" rx="8" fill="' + cr[0] + '" stroke="#012cd3" stroke-width="4"/>'
      );
    }

    function decorSvg(cx, top, w, decor) {
      if (decor === "berries") {
        var out = "";
        [-0.3, -0.1, 0.1, 0.3].forEach(function (f, i) {
          var bx = cx + f * w, by = top - 12 - (i % 2) * 6;
          out += '<circle cx="' + bx + '" cy="' + by + '" r="11" fill="#012cd3"/><circle cx="' + (bx - 3) + '" cy="' + (by - 3) + '" r="2.5" fill="#fff"/>';
        });
        return out;
      }
      if (decor === "flowers") {
        var f = "";
        [-0.28, 0, 0.28].forEach(function (k, i) {
          var fx = cx + k * w, fy = top - 14 - (i === 1 ? 8 : 0);
          for (var a = 0; a < 6; a++) {
            var ang = (a * Math.PI) / 3;
            f += '<circle cx="' + (fx + Math.cos(ang) * 8) + '" cy="' + (fy + Math.sin(ang) * 8) + '" r="7" fill="#c9d3ff" stroke="#012cd3" stroke-width="2.5"/>';
          }
          f += '<circle cx="' + fx + '" cy="' + fy + '" r="5" fill="#012cd3"/>';
        });
        return f;
      }
      var label = (state.text || "С днём рождения").slice(0, 18);
      return '<rect x="' + (cx - 78) + '" y="' + (top - 40) + '" width="156" height="34" rx="17" fill="#fff" stroke="#012cd3" stroke-width="3" transform="rotate(-4 ' + cx + " " + (top - 23) + ')"/>' +
        '<text x="' + cx + '" y="' + (top - 18) + '" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="14" fill="#012cd3" transform="rotate(-4 ' + cx + " " + (top - 23) + ')">' + esc(label) + "</text>";
    }

    function drawCake() {
      var sponge = pick(CB.sponges, state.sponge), cream = pick(CB.creams, state.cream);
      var scale = 0.82 + (state.weight - 1.5) * 0.08;
      var w = 200 * scale, h = 80 * scale;
      var cx = 160, base = 236;
      var svg = '<ellipse cx="160" cy="262" rx="140" ry="12" fill="#c9d3ff"/>' +
        '<rect x="30" y="236" width="260" height="14" rx="7" fill="#012cd3"/>';
      var top;
      if (state.tiers === 2) {
        svg += tier(cx - w / 2, base - h, w, h, sponge, cream);
        var w2 = w * 0.66, h2 = h * 0.85;
        svg += tier(cx - w2 / 2, base - h - h2 - 4, w2, h2, sponge, cream);
        top = base - h - h2 - 10;
        svg += decorSvg(cx, top, w2, state.decor);
      } else {
        svg += tier(cx - w / 2, base - h * 1.3, w, h * 1.3, sponge, cream);
        top = base - h * 1.3 - 6;
        svg += decorSvg(cx, top, w, state.decor);
      }
      document.getElementById("cake-svg").innerHTML = svg;
      var total = Math.round(sponge.price * state.weight / 50) * 50;
      document.getElementById("cake-price").textContent = rub(total);
      var msg = "Здравствуйте! Хочу заказать торт в Moji:\n" +
        "• Бисквит: " + sponge.name + "\n• Крем: " + cream.name + "\n• Декор: " + pick(CB.decors, state.decor).name +
        (state.decor === "sign" && state.text ? " («" + state.text + "»)" : "") +
        "\n• Ярусов: " + state.tiers + "\n• Вес: " + String(state.weight).replace(".", ",") + " кг\n\nОриентировочно: " + rub(total) + "\nДата: ";
      var send = document.getElementById("cake-send");
      send.href = waLink(msg);
    }

    function chips(name, list, label) {
      return '<fieldset class="chips"><legend>' + label + "</legend>" + list.map(function (o) {
        var id = typeof o === "object" ? o.id : String(o);
        var text = typeof o === "object" ? o.name : String(o).replace(".", ",") + " кг";
        return '<label><input type="radio" name="' + name + '" value="' + id + '"' + (String(state[name]) === id ? " checked" : "") + "><span>" + text + "</span></label>";
      }).join("") + "</fieldset>";
    }

    document.getElementById("builder-controls").innerHTML =
      chips("sponge", CB.sponges, "Бисквит") +
      chips("cream", CB.creams, "Крем") +
      chips("decor", CB.decors, "Декор") +
      '<div class="sign-field" hidden><label for="cake-text">Текст надписи</label><input id="cake-text" maxlength="18" placeholder="С днём рождения"></div>' +
      chips("tiers", [{ id: "1", name: "Один ярус" }, { id: "2", name: "Два яруса" }], "Ярусы") +
      chips("weight", CB.weights, "Вес");

    builder.addEventListener("change", function (e) {
      var n = e.target.name;
      if (!n) return;
      var v = e.target.value;
      state[n] = n === "weight" ? parseFloat(v) : n === "tiers" ? parseInt(v, 10) : v;
      builder.querySelector(".sign-field").hidden = state.decor !== "sign";
      var art = document.getElementById("cake-svg");
      if (!reduceMotion) { art.classList.remove("squish"); void art.getBoundingClientRect(); art.classList.add("squish"); }
      drawCake();
    });
    builder.addEventListener("input", function (e) {
      if (e.target.id === "cake-text") { state.text = e.target.value.trim(); drawCake(); }
    });
    drawCake();
  }

  renderAll();
})();
