(function () {
  "use strict";

  var C = window.MOJI_CONTACTS || {};
  var MENU = window.MENU || [];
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
    var order = waLink("Здравствуйте! Хочу заказать: " + item.name);
    var desc = [item.desc, item.unit ? "Цена за " + item.unit : ""].filter(Boolean).join(". ");
    if (desc) desc += ".";
    return (
      '<a class="dish" href="' + order + '" target="_blank" rel="noopener">' +
      '<span class="dish-photo">' + visual + '<span class="dish-cta">Заказать в WhatsApp</span></span>' +
      '<span class="dish-line"><span class="dish-name">' + esc(item.name) + '</span><span class="dots" aria-hidden="true"></span>' +
      '<span class="price">' + rub(item.price) + "</span></span>" +
      (desc ? '<span class="dish-desc">' + esc(desc) + "</span>" : "") +
      "</a>"
    );
  }

  var showcase = document.getElementById("showcase");
  if (showcase) {
    showcase.innerHTML = MENU.filter(function (m) { return m.featured; }).slice(0, 4).map(card).join("");
  }

  /* ---------- Меню с категориями ---------- */
  var tabs = document.getElementById("menu-tabs");
  var grid = document.getElementById("menu-grid");
  var active = "all";
  function renderMenu() {
    if (!tabs || !grid) return;
    tabs.innerHTML = ["all"].concat(Object.keys(CATS)).map(function (k) {
      return '<button type="button" role="tab" aria-selected="' + (k === active) + '" data-cat="' + k + '">' +
        (k === "all" ? "Всё" : CATS[k]) + "</button>";
    }).join("");
    var cats = active === "all" ? Object.keys(CATS) : [active];
    grid.innerHTML = cats.map(function (k) {
      var items = MENU.filter(function (m) { return m.category === k; });
      if (!items.length) return "";
      return '<section class="menu-group" aria-labelledby="cat-' + k + '"><h2 id="cat-' + k + '">' + CATS[k] +
        '</h2><div class="dishes">' + items.map(card).join("") + "</div></section>";
    }).join("");
  }
  renderMenu();

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.cat) {
      active = t.dataset.cat;
      renderMenu();
    } else if (t.classList.contains("nav-toggle")) {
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
