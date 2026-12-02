/*
  Админка Moji (admin.html).
  Всё, что можно поменять без кода: десерты (название, цена, фото, описание, «на главной»,
  «сегодня нет», «скрыть»), категории и контакты. Данные живут в assets/js/menu-data.js.

  Сохранение: кнопка «Опубликовать» одним коммитом записывает в репозиторий на GitHub
  новый menu-data.js, загруженные фото и version.js (чтобы браузеры взяли свежие фото).
  Вход — по ключу доступа GitHub (fine-grained token, Contents: read and write),
  ключ хранится только в этом браузере. GitHub Pages пересобирает сайт за 1–2 минуты.
*/
(function () {
  "use strict";

  var CONFIG = {
    owner: "imamgebekov",
    repo: "moji",
    branch: "claude/project-thread-rao7l0", // если GitHub не скажет, с какой ветки публикуется сайт
    dataPath: "assets/js/menu-data.js",
    versionPath: "assets/js/version.js",
    photoDir: "assets/img/photos/",
  };
  // фото, которые уже лежат на сайте (пока не вошли — список отсюда, после входа — прямо из репозитория)
  var KNOWN_PHOTOS = [
    "dessert-01.jpg", "dessert-02.jpg", "dessert-03.jpg", "meringue-roll.jpg", "dessert-05.jpg", "mochi.jpg",
    "dessert-07.jpg", "dessert-08.jpg", "dessert-09.jpg", "raspberry-tart.jpg", "dessert-11.jpg", "dessert-12.jpg",
    "chocolate-nut-cake.jpg", "chocolate-strawberry-cake.jpg", "chocolate-strawberry-cake-close.jpg", "blueberry-tart.jpg",
    "chocolate-cup.jpg", "mango-cake.jpg", "nut-brittle.jpg", "pastries.jpg", "tarts.jpg", "dessert-to-go.jpg",
  ];
  var TOKEN_KEY = "moji-admin-token";
  var CONTACT_KEYS = ["whatsapp", "phoneDisplay", "address", "entrance", "addressShort", "hours", "instagram"];

  /* ---------- состояние ---------- */
  var state = fromGlobals(window);
  var base = snapshot();            // как было при загрузке / последней публикации
  var photos = KNOWN_PHOTOS.map(function (f) { return CONFIG.photoDir + f; });
  var fresh = {};                   // новые фото: путь -> { data: dataURL, b64 }
  var auth = null;                  // { token, login, branch, dataSha }
  var filter = { cat: "all", q: "" };

  function fromGlobals(w) {
    var C = w.MOJI_CONTACTS || {}, cats = w.CATEGORIES || {};
    var contacts = {};
    CONTACT_KEYS.forEach(function (k) { contacts[k] = C[k] || ""; });
    return {
      contacts: contacts,
      cats: Object.keys(cats).map(function (k) { return { key: k, name: cats[k] }; }),
      items: (w.MENU || []).map(function (m) { return JSON.parse(JSON.stringify(m)); }),
    };
  }
  function snapshot() { return JSON.stringify(state); }
  function parseData(text) {
    var w = {};
    new Function("window", text)(w); // файл свой, из своего репозитория
    if (!Array.isArray(w.MENU) || !w.CATEGORIES) throw new Error("bad data");
    return fromGlobals(w);
  }

  /* ---------- мелочи ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function rub(n) { return Number(n || 0).toLocaleString("ru-RU") + " ₽"; }
  function catName(k) { var c = state.cats.filter(function (c) { return c.key === k; })[0]; return c ? c.name : "Без категории"; }
  function imgSrc(p) { return fresh[p] ? fresh[p].data : p + (window.MOJI_V ? "?v=" + window.MOJI_V : ""); }
  var TR = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
  function slug(s, taken) {
    var b = String(s).toLowerCase().split("").map(function (c) { return TR[c] != null ? TR[c] : c; }).join("")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";
    if (/^\d/.test(b)) b = "x-" + b;
    var k = b, i = 2;
    while (taken(k)) k = b + "-" + i++;
    return k;
  }
  var toastTimer;
  function toast(html, err) {
    var t = $("#toast");
    t.innerHTML = html;
    t.className = "toast is-on" + (err ? " is-err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = "toast"; }, err ? 7000 : 5000);
  }
  function ask(title, text, yes) {
    return new Promise(function (resolve) {
      var d = $("#ask-modal");
      $("#ask-title").textContent = title;
      $("#ask-text").textContent = text;
      $("#ask-yes").textContent = yes || "Да";
      d.returnValue = "";
      d.onclose = function () { resolve(d.returnValue === "yes"); };
      d.showModal();
    });
  }

  // «Отмена» и «×» просто закрывают окно (без проверки полей), а Enter в поле нажимает «Готово»
  document.querySelectorAll('dialog button[value="cancel"]').forEach(function (b) {
    b.type = "button";
    b.addEventListener("click", function () { var d = b.closest("dialog"); d.returnValue = "cancel"; d.close(); });
  });

  /* ---------- вкладки ---------- */
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
      document.querySelectorAll("[data-pane]").forEach(function (p) { p.hidden = p.dataset.pane !== b.dataset.tab; });
    });
  });

  /* ---------- меню: список ---------- */
  function renderChips() {
    $("#chips").innerHTML = [{ key: "all", name: "Всё" }].concat(state.cats).map(function (c) {
      return '<button type="button" data-cat="' + esc(c.key) + '" aria-pressed="' + (filter.cat === c.key) + '">' + esc(c.name) + "</button>";
    }).join("");
  }
  function thumb(p) {
    return '<span class="thumb">' + (p ? '<img src="' + esc(imgSrc(p)) + '" alt="" loading="lazy">' : '<img class="nophoto" src="assets/img/logo-mark.svg" alt="">') + "</span>";
  }
  function renderItems() {
    var q = filter.q.trim().toLowerCase();
    var cats = filter.cat === "all" ? state.cats.map(function (c) { return c.key; }) : [filter.cat];
    // десерты из удалённой категории не теряем
    state.items.forEach(function (m) { if (filter.cat === "all" && cats.indexOf(m.category) === -1) cats.push(m.category); });
    var html = cats.map(function (k) {
      var list = state.items.filter(function (m) { return m.category === k; });
      var shown = list.filter(function (m) { return !q || m.name.toLowerCase().indexOf(q) !== -1; });
      if (!shown.length) return "";
      return '<div class="group"><h3>' + esc(catName(k)) + " · " + list.length + "</h3>" + shown.map(function (m) {
        var i = list.indexOf(m);
        var tags = [];
        if (m.featured) tags.push('<span class="tag tag-blue">на главной</span>');
        if (m.hidden) tags.push('<span class="tag">скрыт</span>');
        if (!m.photo) tags.push('<span class="tag">без фото</span>');
        if (isNew(m.id)) tags.push('<span class="tag tag-new">новый</span>');
        return '<div class="row' + (m.hidden ? " is-hidden" : "") + '" data-id="' + esc(m.id) + '" tabindex="0" role="button" aria-label="Изменить: ' + esc(m.name) + '">' +
          thumb(m.photo) +
          '<div class="row-main"><div class="row-name">' + esc(m.name) + '</div><div class="row-meta">' +
          (m.unit ? "<span>за " + esc(m.unit) + "</span>" : "") + tags.join("") + "</div></div>" +
          '<span class="row-price">' + rub(m.price) + "</span>" +
          '<label class="row-out" data-stop>Сегодня нет <span class="sw"><input type="checkbox" data-out' + (m.soldout ? " checked" : "") + ' aria-label="Сегодня нет: ' + esc(m.name) + '"><span></span></span></label>' +
          '<span class="move" data-stop><button type="button" data-move="-1" aria-label="Выше"' + (i === 0 || q ? " disabled" : "") + '>▲</button>' +
          '<button type="button" data-move="1" aria-label="Ниже"' + (i === list.length - 1 || q ? " disabled" : "") + ">▼</button></span>" +
          "</div>";
      }).join("") + "</div>";
    }).join("");
    $("#items").innerHTML = html || '<p class="empty">Ничего не нашлось.</p>';
  }
  function isNew(id) { return !JSON.parse(base).items.some(function (m) { return m.id === id; }); }

  $("#chips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    filter.cat = b.dataset.cat; renderChips(); renderItems();
  });
  $("#q").addEventListener("input", function (e) { filter.q = e.target.value; renderItems(); });
  $("#items").addEventListener("change", function (e) {
    if (!e.target.matches("[data-out]")) return;
    var m = byId(e.target.closest(".row").dataset.id);
    m.soldout = e.target.checked || undefined;
    changed();
  });
  $("#items").addEventListener("click", function (e) {
    var row = e.target.closest(".row"); if (!row) return;
    var mv = e.target.closest("[data-move]");
    if (mv) { move(state.items, byId(row.dataset.id), +mv.dataset.move, function (m) { return m.category; }); changed(); return; }
    if (e.target.closest("[data-stop]")) return;
    openItem(byId(row.dataset.id));
  });
  $("#items").addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("row")) { e.preventDefault(); openItem(byId(e.target.dataset.id)); }
  });
  function byId(id) { return state.items.filter(function (m) { return m.id === id; })[0]; }
  // сдвиг на соседа той же группы
  function move(arr, el, dir, group) {
    var i = arr.indexOf(el), j = i + dir;
    while (j >= 0 && j < arr.length && group && group(arr[j]) !== group(el)) j += dir;
    if (j < 0 || j >= arr.length) return;
    arr[i] = arr[j]; arr[j] = el;
  }

  /* ---------- окно десерта ---------- */
  var editing = null, draftPhoto = null;
  var itemForm = $("#item-form");
  function openItem(m) {
    editing = m || null;
    var d = m || { category: filter.cat !== "all" ? filter.cat : (state.cats[0] || {}).key, unit: "" };
    $("#item-title").textContent = m ? "Изменить десерт" : "Новый десерт";
    itemForm.elements.category.innerHTML = state.cats.map(function (c) { return '<option value="' + esc(c.key) + '">' + esc(c.name) + "</option>"; }).join("");
    itemForm.elements.name.value = d.name || "";
    itemForm.elements.category.value = d.category || "";
    itemForm.elements.price.value = d.price != null ? d.price : "";
    itemForm.elements.unit.value = d.unit || "";
    itemForm.elements.desc.value = d.desc || "";
    itemForm.elements.featured.checked = !!d.featured;
    itemForm.elements.soldout.checked = !!d.soldout;
    itemForm.elements.hidden.checked = !!d.hidden;
    draftPhoto = d.photo || "";
    $("#item-del").hidden = !m;
    $("#picker").hidden = true;
    renderPhoto();
    $("#item-modal").returnValue = "";
    $("#item-modal").showModal();
    if (!m) setTimeout(function () { itemForm.elements.name.focus(); }, 30);
  }
  function renderPhoto() {
    $("#photo-prev").innerHTML = draftPhoto ? '<img src="' + esc(imgSrc(draftPhoto)) + '" alt="Фото десерта">' : '<img class="nophoto" src="assets/img/logo-mark.svg" alt="Без фото">';
    $("#photo-clear").hidden = !draftPhoto;
  }
  $("#add-item").addEventListener("click", function () {
    if (!state.cats.length) { toast("Сначала добавьте категорию.", true); return; }
    openItem(null);
  });
  $("#photo-clear").addEventListener("click", function () { draftPhoto = ""; renderPhoto(); });
  $("#photo-pick").addEventListener("click", function () {
    var p = $("#picker");
    if (!p.hidden) { p.hidden = true; return; }
    var used = {};
    state.items.forEach(function (m) { if (m.photo && m !== editing) used[m.photo] = m.name; });
    var all = Object.keys(fresh).filter(function (f) { return photos.indexOf(f) === -1; }).concat(photos);
    p.innerHTML = all.map(function (f) {
      return '<button type="button" data-f="' + esc(f) + '" class="' + (f === draftPhoto ? "is-on" : "") + '" title="' + esc(used[f] ? "Уже у: " + used[f] : f.replace(CONFIG.photoDir, "")) + '">' +
        '<img src="' + esc(imgSrc(f)) + '" alt="" loading="lazy">' + (used[f] ? "<em>" + esc(used[f]) + "</em>" : "") + "</button>";
    }).join("");
    p.hidden = false;
  });
  $("#picker").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    draftPhoto = b.dataset.f; renderPhoto(); $("#picker").hidden = true;
  });
  $("#photo-file").addEventListener("change", function (e) {
    var file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    toast("Готовлю фото…");
    shrink(file, 1400).then(function (data) {
      var name = slug(itemForm.elements.name.value || "photo", function () { return false; }) + "-" + Date.now().toString(36) + ".jpg";
      var path = CONFIG.photoDir + name;
      fresh[path] = { data: data, b64: data.split(",")[1] };
      draftPhoto = path; renderPhoto();
      toast("Фото добавлено. Оно появится на сайте после публикации.");
    }).catch(function () { toast("Не получилось открыть это фото. Попробуйте JPG или PNG.", true); });
  });
  // уменьшаем фото в браузере: длинная сторона до max px, JPEG — чтобы сайт грузился быстро
  function shrink(file, max) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        var g = c.getContext("2d");
        g.fillStyle = "#efe7dc"; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }
  $("#item-modal").addEventListener("close", function () {
    if ($("#item-modal").returnValue !== "ok") return;
    var f = itemForm.elements;
    var m = editing || { id: slug(f.name.value, function (k) { return !!byId(k); }) };
    m.name = f.name.value.trim();
    var catChanged = editing && editing.category !== f.category.value;
    m.category = f.category.value;
    m.price = Math.max(0, Math.round(+f.price.value || 0));
    ["unit", "desc"].forEach(function (k) { var v = f[k].value.trim(); if (v) m[k] = v; else delete m[k]; });
    m.photo = draftPhoto || undefined;
    ["featured", "soldout", "hidden"].forEach(function (k) { m[k] = f[k].checked || undefined; });
    if (!editing || catChanged) {
      // новый или переехавший десерт — в конец своей категории
      if (editing) state.items.splice(state.items.indexOf(m), 1);
      var last = -1;
      state.items.forEach(function (x, i) { if (x.category === m.category) last = i; });
      state.items.splice(last === -1 ? state.items.length : last + 1, 0, m);
    }
    changed();
    toast(editing ? "Сохранено в черновике. Не забудьте «Опубликовать»." : "Десерт добавлен. Не забудьте «Опубликовать».");
  });
  $("#item-ok").addEventListener("click", function (e) {
    if (!itemForm.elements.name.value.trim() || itemForm.elements.price.value === "") { e.preventDefault(); itemForm.reportValidity(); }
  });
  $("#item-del").addEventListener("click", function () {
    var m = editing;
    $("#item-modal").close();
    ask("Удалить «" + m.name + "»?", "Десерт пропадёт с сайта после публикации. Если он просто закончился, лучше включить «Сегодня нет» или «Скрыть».", "Удалить").then(function (yes) {
      if (!yes) return;
      state.items.splice(state.items.indexOf(m), 1);
      changed();
    });
  });

  /* ---------- категории ---------- */
  function renderCats() {
    $("#cats").innerHTML = '<div class="group">' + state.cats.map(function (c, i) {
      var n = state.items.filter(function (m) { return m.category === c.key; }).length;
      return '<div class="row" data-key="' + esc(c.key) + '" tabindex="0" role="button" aria-label="Изменить: ' + esc(c.name) + '">' +
        '<div class="row-main"><div class="row-name">' + esc(c.name) + '</div><div class="row-meta"><span>' + n + " " + plural(n, "десерт", "десерта", "десертов") + "</span></div></div>" +
        '<span class="move" data-stop><button type="button" data-move="-1" aria-label="Выше"' + (i === 0 ? " disabled" : "") + '>▲</button>' +
        '<button type="button" data-move="1" aria-label="Ниже"' + (i === state.cats.length - 1 ? " disabled" : "") + ">▼</button></span></div>";
    }).join("") + "</div>";
  }
  function plural(n, a, b, c) { var d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; }
  var editingCat = null, catForm = $("#cat-form");
  function openCat(c) {
    editingCat = c || null;
    $("#cat-title").textContent = c ? "Изменить категорию" : "Новая категория";
    catForm.elements.name.value = c ? c.name : "";
    var n = c ? state.items.filter(function (m) { return m.category === c.key; }).length : 0;
    $("#cat-del").hidden = !c;
    $("#cat-note").textContent = c && n ? "В категории " + n + " " + plural(n, "десерт", "десерта", "десертов") + ". Удалить её можно, когда она пустая." : "";
    $("#cat-modal").returnValue = "";
    $("#cat-modal").showModal();
  }
  $("#add-cat").addEventListener("click", function () { openCat(null); });
  $("#cats").addEventListener("click", function (e) {
    var row = e.target.closest(".row"); if (!row) return;
    var c = state.cats.filter(function (x) { return x.key === row.dataset.key; })[0];
    var mv = e.target.closest("[data-move]");
    if (mv) { move(state.cats, c, +mv.dataset.move); changed(); return; }
    if (e.target.closest("[data-stop]")) return;
    openCat(c);
  });
  $("#cats").addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("row")) { e.preventDefault(); e.target.click(); }
  });
  $("#cat-modal").addEventListener("close", function () {
    if ($("#cat-modal").returnValue !== "ok") return;
    var name = catForm.elements.name.value.trim(); if (!name) return;
    if (editingCat) editingCat.name = name;
    else state.cats.push({ key: slug(name, function (k) { return state.cats.some(function (c) { return c.key === k; }); }), name: name });
    changed();
  });
  $("#cat-del").addEventListener("click", function () {
    var c = editingCat;
    if (state.items.some(function (m) { return m.category === c.key; })) { toast("Сначала перенесите десерты из этой категории в другую.", true); return; }
    $("#cat-modal").close();
    state.cats.splice(state.cats.indexOf(c), 1);
    if (filter.cat === c.key) filter.cat = "all";
    changed();
  });

  /* ---------- контакты ---------- */
  var infoForm = $("#info-form");
  function renderInfo() { CONTACT_KEYS.forEach(function (k) { infoForm.elements[k].value = state.contacts[k] || ""; }); }
  infoForm.addEventListener("input", function (e) {
    var k = e.target.name; if (!k) return;
    state.contacts[k] = k === "whatsapp" ? e.target.value.replace(/\D/g, "") : e.target.value.trim();
    changed(true);
  });
  infoForm.elements.whatsapp.addEventListener("blur", function () { infoForm.elements.whatsapp.value = state.contacts.whatsapp; });
  infoForm.addEventListener("submit", function (e) { e.preventDefault(); });

  /* ---------- что изменилось ---------- */
  function diff() {
    var b = JSON.parse(base), out = [];
    var bi = {}; b.items.forEach(function (m) { bi[m.id] = JSON.stringify(m); });
    var ni = {}; state.items.forEach(function (m) { ni[m.id] = 1; });
    var add = state.items.filter(function (m) { return !bi[m.id]; }).length;
    var del = b.items.filter(function (m) { return !ni[m.id]; }).length;
    var mod = state.items.filter(function (m) { return bi[m.id] && bi[m.id] !== JSON.stringify(clean(m)); }).length;
    var order = b.items.map(function (m) { return m.id; }).filter(function (id) { return ni[id]; }).join() !==
      state.items.map(function (m) { return m.id; }).filter(function (id) { return bi[id]; }).join();
    if (add) out.push("добавлено " + add);
    if (mod) out.push("изменено " + mod);
    if (del) out.push("удалено " + del);
    if (order && !add && !mod && !del) out.push("порядок десертов");
    if (JSON.stringify(b.cats) !== JSON.stringify(state.cats)) out.push("категории");
    if (JSON.stringify(b.contacts) !== JSON.stringify(state.contacts)) out.push("контакты");
    return out;
  }
  function clean(m) { return JSON.parse(JSON.stringify(m)); } // убирает поля со значением undefined
  function changed(quiet) {
    state.items = state.items.map(clean);
    var d = diff(), dirty = snapshot() !== base;
    $("#bar").classList.toggle("has-changes", dirty);
    $("#bar-text").textContent = dirty ? "Не опубликовано: " + (d.join(", ") || "мелкие правки") + "." :
      (auth ? "Всё опубликовано." : "Изменений нет. Чтобы публиковать, нужно войти.");
    $("#publish").disabled = !dirty;
    $("#undo-all").hidden = !dirty;
    if (quiet) return;
    renderChips(); renderItems(); renderCats();
  }
  $("#undo-all").addEventListener("click", function () {
    ask("Отменить все правки?", "Вернётся то, что сейчас на сайте.", "Отменить правки").then(function (yes) {
      if (!yes) return;
      state = JSON.parse(base); renderInfo(); changed();
    });
  });
  window.addEventListener("beforeunload", function (e) {
    if (snapshot() !== base) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- GitHub ---------- */
  function api(path, opts) {
    opts = opts || {};
    return fetch("https://api.github.com/" + path, {
      method: opts.method || "GET",
      headers: { Authorization: "Bearer " + auth.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.message || "HTTP " + r.status); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  var R = function () { return "repos/" + CONFIG.owner + "/" + CONFIG.repo + "/"; };
  function b64text(b64) {
    var bin = atob(b64.replace(/\s/g, "")), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function login(token) {
    auth = { token: token };
    return api(R().slice(0, -1)).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) { var e = new Error("no push"); e.status = 403; throw e; }
      return Promise.all([
        api("user").then(function (u) { return u.login; }).catch(function () { return "GitHub"; }),
        api(R() + "pages").then(function (p) { return p.source && p.source.branch; }).catch(function () { return null; }),
      ]);
    }).then(function (r) {
      auth.login = r[0];
      auth.branch = r[1] || CONFIG.branch;
      try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
      $("#who").textContent = auth.login;
      $("#who").classList.add("is-in");
      return loadRemote();
    }).catch(function (e) { auth = null; throw e; });
  }
  // свежие данные прямо из репозитория (кэш сайта может отставать на пару минут)
  function loadRemote() {
    var ref = "?ref=" + encodeURIComponent(auth.branch);
    return Promise.all([
      api(R() + "contents/" + CONFIG.dataPath + ref),
      api(R() + "contents/" + CONFIG.photoDir.replace(/\/$/, "") + ref).catch(function () { return null; }),
    ]).then(function (r) {
      auth.dataSha = r[0].sha;
      if (r[1]) photos = r[1].filter(function (f) { return /\.(jpe?g|png|webp)$/i.test(f.name); }).map(function (f) { return f.path; });
      var remote = parseData(b64text(r[0].content));
      if (snapshot() === base) { state = remote; base = snapshot(); renderInfo(); }
      else base = JSON.stringify(remote); // правки, сделанные до входа, не теряем
      changed();
    });
  }
  function loginError(e) {
    if (e.status === 401) return "Ключ не подошёл. Проверьте, что скопировали его целиком.";
    if (e.status === 404) return "Ключ не видит репозиторий moji. В Repository access выберите moji.";
    if (e.status === 403) return "У ключа нет права записи: Contents → Read and write.";
    return "Не получилось связаться с GitHub. Проверьте интернет и попробуйте ещё раз.";
  }

  var afterLogin = null;
  function openLogin(then) {
    afterLogin = then || null;
    $("#login-err").hidden = true;
    $("#login-form").elements.token.value = "";
    $("#login-modal").returnValue = "";
    $("#login-modal").showModal();
  }
  $("#login-ok").addEventListener("click", function (e) {
    e.preventDefault();
    var t = $("#login-form").elements.token.value.trim();
    if (!t) return;
    var btn = e.target; btn.disabled = true; btn.textContent = "Проверяю…";
    login(t).then(function () {
      $("#login-modal").close();
      toast("Вы вошли как " + esc(auth.login) + ".");
      if (afterLogin) afterLogin();
    }).catch(function (err) {
      var el = $("#login-err"); el.textContent = loginError(err); el.hidden = false;
    }).then(function () { btn.disabled = false; btn.textContent = "Войти"; });
  });
  $("#who").addEventListener("click", function () {
    if (!auth) { openLogin(); return; }
    ask("Выйти?", "Ключ будет удалён из этого браузера. Неопубликованные правки останутся на странице, пока вы её не закроете.", "Выйти").then(function (yes) {
      if (!yes) return;
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      auth = null; $("#who").textContent = "Войти"; $("#who").classList.remove("is-in"); changed(true);
    });
  });

  /* ---------- публикация одним коммитом ---------- */
  function buildFile() {
    var lines = [], cat = null;
    state.items.forEach(function (m) {
      if (cat !== null && m.category !== cat) lines.push("");
      cat = m.category;
      var p = ["id: " + JSON.stringify(m.id), "category: " + JSON.stringify(m.category), "name: " + JSON.stringify(m.name), "price: " + (+m.price || 0)];
      ["desc", "unit", "photo"].forEach(function (k) { if (m[k]) p.push(k + ": " + JSON.stringify(m[k])); });
      ["featured", "soldout", "hidden"].forEach(function (k) { if (m[k]) p.push(k + ": true"); });
      lines.push("  { " + p.join(", ") + " },");
    });
    var C = {}; CONTACT_KEYS.forEach(function (k) { C[k] = state.contacts[k] || ""; });
    return "/*\n" +
      "  Данные сайта Moji: контакты, категории и меню. Этот файл пишет админка (admin.html):\n" +
      "  менять его руками не нужно, но можно.\n\n" +
      "  Поля позиции: id, category (ключ CATEGORIES), name, price (₽), desc и unit (необязательно),\n" +
      "  photo (путь к фото, без него — плашка с логотипом), featured (на главной),\n" +
      "  soldout (сегодня нет, можно заказать заранее), hidden (скрыто с сайта).\n" +
      "*/\n\n" +
      "window.MOJI_CONTACTS = " + JSON.stringify(C, null, 2) + ";\n\n" +
      "window.CATEGORIES = {\n" + state.cats.map(function (c) { return "  " + JSON.stringify(c.key) + ": " + JSON.stringify(c.name) + ","; }).join("\n") + "\n};\n\n" +
      "window.MENU = [\n" + lines.join("\n") + "\n];\n";
  }
  function stamp() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
  }

  function publish(force) {
    if (!auth) { openLogin(function () { publish(); }); return; }
    var btn = $("#publish"); btn.disabled = true; btn.textContent = "Публикую…";
    var head, dataBlob, v = stamp();
    var used = {}; state.items.forEach(function (m) { if (m.photo && fresh[m.photo]) used[m.photo] = fresh[m.photo]; });
    var branchRef = "git/ref/heads/" + auth.branch;
    api(R() + branchRef).then(function (ref) {
      head = ref.object.sha;
      return api(R() + "contents/" + CONFIG.dataPath + "?ref=" + encodeURIComponent(auth.branch));
    }).then(function (cur) {
      if (!force && auth.dataSha && cur.sha !== auth.dataSha) { var e = new Error("conflict"); e.conflict = true; throw e; }
      return api(R() + "git/commits/" + head);
    }).then(function (commit) {
      var files = Object.keys(used).map(function (p) { return { path: p, content: used[p].b64, encoding: "base64" }; });
      files.push({ path: CONFIG.dataPath, content: buildFile(), encoding: "utf-8" });
      files.push({ path: CONFIG.versionPath, content: 'window.MOJI_V = "' + v + '";\n', encoding: "utf-8" });
      return Promise.all(files.map(function (f) {
        return api(R() + "git/blobs", { method: "POST", body: { content: f.content, encoding: f.encoding } }).then(function (b) {
          if (f.path === CONFIG.dataPath) dataBlob = b.sha;
          return { path: f.path, mode: "100644", type: "blob", sha: b.sha };
        });
      })).then(function (tree) {
        return api(R() + "git/trees", { method: "POST", body: { base_tree: commit.tree.sha, tree: tree } });
      });
    }).then(function (tree) {
      var d = diff();
      return api(R() + "git/commits", { method: "POST", body: { message: "Админка: " + (d.join(", ") || "правки"), tree: tree.sha, parents: [head] } });
    }).then(function (c) {
      return api(R() + "git/refs/heads/" + auth.branch, { method: "PATCH", body: { sha: c.sha } });
    }).then(function () {
      auth.dataSha = dataBlob;
      Object.keys(used).forEach(function (p) { if (photos.indexOf(p) === -1) photos.unshift(p); });
      window.MOJI_V = v;
      base = snapshot();
      changed();
      toast('Опубликовано. Сайт обновится через 1–2 минуты. <a href="menu.html" target="_blank" rel="noopener">Открыть меню</a>');
    }).catch(function (e) {
      if (e.conflict) {
        ask("Меню на сайте уже изменилось", "Пока вы редактировали, меню поменяли в другом месте (например, с другого устройства). Если опубликовать, ваши правки заменят те.", "Опубликовать мои").then(function (yes) {
          if (yes) publish(true);
        });
        return;
      }
      if (e.status === 401) { auth = null; $("#who").textContent = "Войти"; $("#who").classList.remove("is-in"); openLogin(function () { publish(); }); return; }
      toast("Не получилось опубликовать: " + esc(e.message) + ". Правки на месте, попробуйте ещё раз.", true);
    }).then(function () {
      btn.textContent = "Опубликовать на сайте";
      btn.disabled = snapshot() === base;
    });
  }
  $("#publish").addEventListener("click", function () { publish(); });

  /* ---------- старт ---------- */
  renderInfo();
  changed();
  var saved = null;
  try { saved = localStorage.getItem(TOKEN_KEY); } catch (e) {}
  if (saved) {
    $("#who").textContent = "Вхожу…";
    login(saved).catch(function (e) {
      $("#who").textContent = "Войти";
      if (e.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch (x) {} toast("Ключ доступа больше не действует, войдите заново.", true); }
    });
  }

  window.MOJI_ADMIN = { build: buildFile, state: function () { return state; } }; // для проверки
})();
