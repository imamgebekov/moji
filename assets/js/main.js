(function () {
  "use strict";

  var C = window.MOJI_CONTACTS || {};
  var MENU = (window.MENU || []).filter(function (m) { return !m.hidden; }); // скрытые в админке не показываем
  var CATS = window.CATEGORIES || {};

  function rub(n) {
    return n.toLocaleString("ru-RU") + " ₽";
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function waLink(text) {
    return "https://wa.me/" + C.whatsapp + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  /* ---------- Карточка десерта ---------- */
  function card(item) {
    var visual = item.photo
      ? '<img src="' + esc(item.photo) + (window.MOJI_V ? "?v=" + window.MOJI_V : "") + '" alt="" loading="lazy" decoding="async">'
      : '<span class="no-photo"><img src="assets/img/logo-mark.svg" alt=""></span>';
    var out = !!item.soldout;
    var order = waLink("Здравствуйте! Хочу заказать" + (out ? " заранее" : "") + ": " + item.name);
    var desc = [out ? "Сегодня закончился, можно заказать заранее" : "", item.desc, item.unit ? "Цена за " + item.unit : ""].filter(Boolean).join(". ");
    if (desc) desc += ".";
    return (
      '<a class="dish' + (out ? " is-out" : "") + '" href="' + order + '" target="_blank" rel="noopener">' +
      '<span class="dish-photo">' + visual + (out ? '<span class="dish-flag">Сегодня нет</span>' : "") +
      '<span class="dish-cta">' + (out ? "Заказать заранее" : "Заказать в WhatsApp") + "</span></span>" +
      '<span class="dish-line"><span class="dish-name">' + esc(item.name) + '</span><span class="dots" aria-hidden="true"></span>' +
      '<span class="price">' + rub(item.price) + "</span></span>" +
      (desc ? '<span class="dish-desc">' + esc(desc) + "</span>" : "") +
      "</a>"
    );
  }

  var showcase = document.getElementById("showcase");
  if (showcase) {
    showcase.innerHTML = MENU.filter(function (m) { return m.featured && !m.soldout; }).slice(0, 4).map(card).join("");
  }

  /* ---------- Меню с категориями ---------- */
  // Под активной вкладкой стеклянная капля: она перетекает к выбранной вкладке.
  // Передний край догоняет быстрее заднего, поэтому в движении капля вытягивается.
  // Карточки при смене категории мягко гаснут и появляются по очереди.
  var tabs = document.getElementById("menu-tabs");
  var grid = document.getElementById("menu-grid");
  var active = "all";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var drop = null, edge = { l: 0, r: 0, vl: 0, vr: 0, tl: 0, tr: 0 }, dropRaf = 0, swapTimer = 0;
  function renderTabs() {
    tabs.innerHTML = '<span class="tab-drop" aria-hidden="true"></span>' + ["all"].concat(Object.keys(CATS)).map(function (k) {
      return '<button type="button" role="tab" aria-selected="' + (k === active) + '" tabindex="' + (k === active ? 0 : -1) + '" data-cat="' + k + '">' +
        (k === "all" ? "Всё" : CATS[k]) + "</button>";
    }).join("");
    drop = tabs.querySelector(".tab-drop");
  }
  function renderGrid() {
    var cats = active === "all" ? Object.keys(CATS) : [active], n = 0;
    grid.innerHTML = cats.map(function (k) {
      var items = MENU.filter(function (m) { return m.category === k; });
      if (!items.length) return "";
      return '<section class="menu-group" aria-labelledby="cat-' + k + '"><h2 id="cat-' + k + '" style="--i:' + (n++) + '">' + CATS[k] +
        '</h2><div class="dishes">' + items.map(function (it) { return card(it).replace('<a class="dish"', '<a class="dish" style="--i:' + Math.min(n++, 12) + '"'); }).join("") + "</div></section>";
    }).join("");
  }
  function aim(jump) {
    var b = tabs.querySelector('[aria-selected="true"]');
    if (!b || !drop) return;
    edge.tl = b.offsetLeft; edge.tr = b.offsetLeft + b.offsetWidth;
    if (jump || calm) { edge.l = edge.tl; edge.r = edge.tr; edge.vl = edge.vr = 0; paint(); return; }
    if (!dropRaf) { var last = 0; dropRaf = requestAnimationFrame(function step(t) {
      var dt = Math.min(.032, (t - (last || t)) / 1000); last = t;
      var right = edge.tl > edge.l;                      // в какую сторону едем: ведущий край жёстче
      var kL = right ? 90 : 210, kR = right ? 210 : 90;
      edge.vl += ((edge.tl - edge.l) * kL - edge.vl * 2 * Math.sqrt(kL) * .82) * dt;
      edge.vr += ((edge.tr - edge.r) * kR - edge.vr * 2 * Math.sqrt(kR) * .82) * dt;
      edge.l += edge.vl * dt; edge.r += edge.vr * dt;
      paint();
      if (Math.abs(edge.tl - edge.l) + Math.abs(edge.tr - edge.r) + Math.abs(edge.vl) + Math.abs(edge.vr) > .3) dropRaf = requestAnimationFrame(step);
      else { edge.l = edge.tl; edge.r = edge.tr; paint(); dropRaf = 0; }
    }); }
  }
  function paint() {
    var w = Math.max(8, edge.r - edge.l), rest = edge.tr - edge.tl || w;
    var stretch = Math.max(0, w / rest - 1), speed = Math.min(1, (Math.abs(edge.vl) + Math.abs(edge.vr)) / 3000);
    drop.style.transform = "translateX(" + edge.l.toFixed(2) + "px) scaleY(" + (1 - Math.min(.16, stretch * .22)).toFixed(3) + ")";
    drop.style.width = w.toFixed(2) + "px";
    drop.style.setProperty("--glint", speed.toFixed(3));
  }
  function select(k, focus) {
    if (k === active) return;
    active = k;
    tabs.querySelectorAll("button").forEach(function (b) {
      var on = b.dataset.cat === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1;
      if (on) { if (focus) b.focus(); b.scrollIntoView({ block: "nearest", inline: "center", behavior: calm ? "auto" : "smooth" }); }
    });
    aim();
    if (calm) { renderGrid(); return; }
    clearTimeout(swapTimer);
    grid.classList.add("is-leaving");
    swapTimer = setTimeout(function () {
      renderGrid();
      grid.classList.remove("is-leaving");
      var bar = document.querySelector(".tabs-bar");
      if (bar && grid.getBoundingClientRect().top < bar.getBoundingClientRect().bottom) {
        window.scrollTo({ top: window.scrollY + grid.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 8, behavior: "smooth" });
      }
    }, 180);
  }
  if (tabs && grid) {
    renderTabs(); renderGrid(); aim(true);
    window.addEventListener("resize", function () { aim(true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { aim(true); });
    tabs.addEventListener("click", function (e) { var b = e.target.closest("button[data-cat]"); if (b) select(b.dataset.cat); });
    tabs.addEventListener("keydown", function (e) {             // стрелки между вкладками, как у настоящих tablist
      var list = Array.prototype.slice.call(tabs.querySelectorAll("button")), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : -2;
      if (j === -2) return;
      e.preventDefault(); j = (j + list.length) % list.length; select(list[j].dataset.cat, true);
    });
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.classList.contains("nav-toggle")) {
      var open = document.body.classList.toggle("nav-open");
      t.setAttribute("aria-expanded", String(open));
    }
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
  // адрес, часы, Instagram и карта тоже берутся из menu-data.js (их правят в админке)
  var info = {
    address: C.address && esc(C.address) + (C.entrance ? "<br>" + esc(C.entrance) : ""),
    hours: C.hours && esc(C.hours),
    short: C.hours && esc([C.addressShort || C.address, C.hours].filter(Boolean).join(". ")),
  };
  document.querySelectorAll("[data-info]").forEach(function (el) {
    var v = info[el.getAttribute("data-info")];
    if (v) el.innerHTML = v;
  });
  if (C.instagram) document.querySelectorAll("[data-instagram]").forEach(function (a) { a.href = C.instagram; });
  if (C.address) {
    var q = encodeURIComponent(C.address);
    document.querySelectorAll("a[data-map]").forEach(function (a) { a.href = "https://yandex.ru/maps/?text=" + q; });
    document.querySelectorAll("iframe[data-map]").forEach(function (f) {
      var src = "https://yandex.ru/map-widget/v1/?text=" + q + "&z=16";
      if (f.src !== src) f.src = src;
    });
  }


  /* ---------- Заявка для заведения → WhatsApp ---------- */
  var form = document.getElementById("b2b-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements;
      var err = document.getElementById("form-error");
      var missing = ["venue", "name", "phone"].filter(function (n) { return !f[n].value.trim(); });
      err.hidden = !missing.length;
      if (missing.length) {
        f[missing[0]].focus();
        return;
      }
      var msg = "Здравствуйте! Заявка от заведения.\n" +
        "Заведение: " + f.venue.value.trim() + " (" + f.type.value + ")\n" +
        "Контакт: " + f.name.value.trim() + ", " + f.phone.value.trim() +
        (f.volume.value.trim() ? "\nОбъём в неделю: " + f.volume.value.trim() : "") +
        (f.note.value.trim() ? "\nКомментарий: " + f.note.value.trim() : "");
      window.open(waLink(msg), "_blank", "noopener");
    });
  }

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

})();
