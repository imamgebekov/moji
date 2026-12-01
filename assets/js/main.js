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
      ? '<img src="' + esc(item.photo) + '" alt="' + esc(item.name) + '" loading="lazy">'
      : '<span class="no-photo"><img src="assets/img/logo-mark.svg" alt=""></span>';
    var order = waLink("Здравствуйте! Хочу заказать: " + item.name);
    return (
      '<article class="dish">' +
      '<div class="dish-photo">' + visual + "</div>" +
      '<div class="dish-body">' +
      '<h3 class="dish-name">' + esc(item.name) + "</h3>" +
      '<p class="dish-desc">' + esc(item.desc) + "</p>" +
      '<div class="dish-foot"><span class="price">' + rub(item.price) + " <small>за " + esc(item.unit) + "</small></span>" +
      '<a class="link" href="' + order + '" target="_blank" rel="noopener">Заказать</a></div>' +
      "</div></article>"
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

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Мягкое появление блоков при прокрутке ---------- */
  var reveal = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    reveal.forEach(function (el) {
      el.classList.add("pending");
      io.observe(el);
    });
  }
})();
