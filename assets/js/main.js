(function () {
  "use strict";

  var C = window.MOJI_CONTACTS || {};
  var MENU = window.MENU || [];
  var CATS = window.CATEGORIES || {};
  var CART_KEY = "moji-cart";

  /* ---------- Иллюстрации (пока нет фотографий) ---------- */
  var ICONS = {
    cake:
      '<path d="M14 98h92"/><rect x="24" y="56" width="72" height="40" rx="6"/><path d="M24 77h72"/>' +
      '<path d="M24 63q6 9 12 0t12 0 12 0 12 0 12 0 12 0"/><circle cx="60" cy="45" r="6"/><path d="M60 39q3-9 11-11"/>',
    tart:
      '<path d="M16 72h88l-9 20H25z"/><path d="M34 72l-3 20M50 72l-1 20M70 72l1 20M86 72l3 20"/>' +
      '<path d="M26 72q-4-10 6-12h56q10 2 6 12"/><circle cx="42" cy="56" r="7"/><circle cx="60" cy="52" r="8"/><circle cx="78" cy="56" r="7"/>',
    eclair:
      '<rect x="14" y="54" width="92" height="26" rx="13"/><path d="M20 60q40-12 80 0"/>' +
      '<path d="M34 50l2 4M50 47l1 4M66 47l-1 4M82 50l-2 4"/><path d="M14 92h92"/>',
    cheesecake:
      '<path d="M18 74l66-22 18 10v22l-84 12z"/><path d="M18 74l84-12"/><path d="M18 82l84-12" opacity=".5"/>' +
      '<path d="M52 63q4 10-2 14M70 58q5 12-1 16"/><circle cx="84" cy="46" r="5"/>',
    cup:
      '<path d="M36 36h48l-7 60H43z"/><path d="M39 58h42M41 76h38"/>' +
      '<rect x="44" y="26" width="10" height="10" rx="2"/><rect x="60" y="22" width="10" height="10" rx="2"/><path d="M78 30l14-20"/>',
    croissant:
      '<path d="M16 78C28 38 92 38 104 78c-9-8-18-7-22 2-8-14-36-14-44 0-4-9-13-10-22-2z"/>' +
      '<path d="M44 52l6 24M60 46v28M76 52l-6 24"/>',
    cookie:
      '<circle cx="60" cy="62" r="34"/><path d="M46 48l5 3-3 5zM70 46l6 2-2 6zM50 72l6 1-2 5zM74 70l5 4-5 3zM62 60l4 2-3 4z"/>',
    roll:
      '<circle cx="60" cy="62" r="32"/><path d="M60 62c0-5 7-5 7 0 0 9-14 9-14 0 0-13 21-13 21 0 0 17-28 17-28 0 0-21 35-21 35 0"/>',
  };

  function illo(name, cls) {
    return (
      '<svg class="' + (cls || "illo") + '" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.cake) + "</svg>"
    );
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
      '<div class="plate">' + visual + "</div>" +
      '<h3 class="dish-name">' + esc(item.name) + "</h3>" +
      '<p class="dish-desc">' + esc(item.desc) + "</p>" +
      '<div class="dish-foot"><span class="price">' + rub(item.price) +
      '<small> / ' + esc(item.unit) + "</small></span>" + control + "</div></article>"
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
      b.textContent = count;
      b.hidden = !count;
    });

    var list = document.getElementById("cart-list");
    if (!list) return;
    if (!lines.length) {
      list.innerHTML =
        '<p class="cart-empty">Здесь пока пусто. Добавьте десерты из меню, и мы соберём сообщение для WhatsApp.</p>' +
        '<a class="btn btn-ghost" href="menu.html">Открыть меню</a>';
    } else {
      list.innerHTML = lines
        .map(function (l) {
          return '<div class="cart-line">' + illo(l.item.icon, "cart-illo") +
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

  renderAll();
})();
