/*
  Служебная страница admin.html: какой десерт на каком фото.
  Результат — новый menu-data.js, который скачивается и загружается в репозиторий.
  Сами позиции и цены здесь не меняются, только фото и «на главной».
*/
(function () {
  "use strict";
  var DIR = "assets/img/photos/";
  // фото от Moji (01.12.2026) и два снимка из Instagram, которые уже стоят в меню
  var PHOTOS = [
    "dessert-01.jpg", "dessert-02.jpg", "dessert-03.jpg", "meringue-roll.jpg", "dessert-05.jpg", "mochi.jpg",
    "dessert-07.jpg", "dessert-08.jpg", "dessert-09.jpg", "raspberry-tart.jpg", "dessert-11.jpg", "dessert-12.jpg",
    "chocolate-nut-cake.jpg", "chocolate-strawberry-cake.jpg",
  ];
  var MENU = window.MENU.map(function (m) { return Object.assign({}, m); });
  var CATS = window.CATEGORIES;
  var byId = {};
  MENU.forEach(function (m) { byId[m.id] = m; });

  // текущее состояние: фото -> id десерта
  var map = {}, feat = {};
  MENU.forEach(function (m) {
    if (m.photo) {
      var f = m.photo.replace(DIR, "");
      if (PHOTOS.indexOf(f) === -1) PHOTOS.push(f);
      map[f] = m.id;
      if (m.featured) feat[f] = true;
    }
  });
  var changed = false;

  function rub(n) { return n.toLocaleString("ru-RU") + " ₽"; }
  function options(sel) {
    var html = '<option value="">— не показывать —</option>';
    Object.keys(CATS).forEach(function (c) {
      html += '<optgroup label="' + CATS[c] + '">';
      MENU.filter(function (m) { return m.category === c; }).forEach(function (m) {
        html += '<option value="' + m.id + '"' + (m.id === sel ? " selected" : "") + ">" + m.name + " — " + rub(m.price) + "</option>";
      });
      html += "</optgroup>";
    });
    return html;
  }

  var grid = document.getElementById("adm-grid");
  function render() {
    grid.innerHTML = PHOTOS.map(function (f, i) {
      var id = map[f] || "", m = byId[id];
      return '<div class="adm-card' + (id ? "" : " is-off") + '" data-f="' + f + '">' +
        '<img src="' + DIR + f + '" alt="Фото ' + (i + 1) + '" loading="lazy">' +
        '<select aria-label="Десерт на фото ' + (i + 1) + '">' + options(id) + "</select>" +
        '<div class="adm-price"><span>' + (m ? CATS[m.category] : "Фото " + (i + 1)) + "</span>" + (m ? "<b>" + rub(m.price) + "</b>" : "") + "</div>" +
        '<label><input type="checkbox"' + (feat[f] ? " checked" : "") + (id ? "" : " disabled") + "> На главной</label>" +
        '<div class="adm-note"></div></div>';
    }).join("");
  }
  render();

  function status(note) {
    var used = Object.keys(map).filter(function (f) { return map[f]; }).length;
    var home = Object.keys(feat).filter(function (f) { return feat[f] && map[f]; }).length;
    document.getElementById("adm-status").textContent =
      (changed ? "Есть изменения. " : "") + "С фото: " + used + " из " + MENU.length + " десертов, на главной: " + home + "." + (note ? " " + note : "");
  }
  status();

  grid.addEventListener("change", function (e) {
    var card = e.target.closest(".adm-card"), f = card.dataset.f, note = "";
    if (e.target.tagName === "SELECT") {
      var id = e.target.value;
      // у десерта одно фото: если оно уже было у другого снимка, снимаем там
      Object.keys(map).forEach(function (g) {
        if (g !== f && id && map[g] === id) { map[g] = ""; note = "«" + byId[id].name + "» было на другом фото — там снято."; }
      });
      map[f] = id;
      if (!id) feat[f] = false;
    } else {
      feat[f] = e.target.checked;
    }
    changed = true;
    render();
    status(note);
  });

  function build() {
    var photoOf = {}, featOf = {};
    Object.keys(map).forEach(function (f) { if (map[f]) { photoOf[map[f]] = DIR + f; if (feat[f]) featOf[map[f]] = true; } });
    var lines = [], cat = null;
    MENU.forEach(function (m) {
      if (cat !== null && m.category !== cat) lines.push("");
      cat = m.category;
      var parts = ['id: "' + m.id + '"', 'category: "' + m.category + '"', "name: " + JSON.stringify(m.name), "price: " + m.price];
      if (m.desc) parts.push("desc: " + JSON.stringify(m.desc));
      if (m.unit) parts.push('unit: "' + m.unit + '"');
      if (photoOf[m.id]) parts.push('photo: "' + photoOf[m.id] + '"');
      if (featOf[m.id]) parts.push("featured: true");
      lines.push("  { " + parts.join(", ") + " },");
    });
    var C = window.MOJI_CONTACTS;
    return "/*\n" +
      "  Меню кондитерской Moji — единственное место, где хранятся позиции, цены и контакты.\n" +
      "  Цена тортов, тартов, рулета и пирога — за целый. Фото расставлены на странице admin.html.\n\n" +
      "  Поля позиции: id, category (ключ CATEGORIES), name, price (₽), desc и unit (необязательно),\n" +
      "  photo (путь к фото, без него — плашка с логотипом), featured (true — показать на главной).\n" +
      "*/\n\n" +
      "window.MOJI_CONTACTS = {\n  whatsapp: " + JSON.stringify(C.whatsapp) + ",\n  phoneDisplay: " + JSON.stringify(C.phoneDisplay) + ",\n};\n\n" +
      "window.CATEGORIES = {\n" + Object.keys(CATS).map(function (k) { return "  " + k + ": " + JSON.stringify(CATS[k]) + ","; }).join("\n") + "\n};\n\n" +
      "window.MENU = [\n" + lines.join("\n") + "\n];\n";
  }

  document.getElementById("adm-save").addEventListener("click", function () {
    var blob = new Blob([build()], { type: "text/javascript;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "menu-data.js";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    status("Файл скачан — теперь «Загрузить на GitHub».");
  });
  window.MOJI_ADMIN_BUILD = build; // для проверки
})();
