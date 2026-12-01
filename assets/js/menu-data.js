/*
  Меню кондитерской Moji — единственное место, где хранятся позиции, цены и контакты.
  Названия и цены от Moji (01.12.2026). Цена тортов, тартов, рулета и пирога — за целый.

  Поля позиции:
    id        — уникальный латинский идентификатор
    category  — один из ключей CATEGORIES
    name      — название
    price     — цена в рублях (число)
    desc      — короткое описание (необязательно)
    unit      — за что цена: "торт" (целиком), "шт" и т. п. (необязательно)
    photo     — путь к фото (необязательно). Без фото показывается аккуратная плашка с логотипом
    featured  — true, чтобы показать на главной

  Фото у «Сникерса» и шоколадного торта подобраны по снимкам из Instagram — проверить.
  Фото рулета, моти-кейка и тарта с малиной прислал Moji. Ещё 9 присланных фото лежат
  в assets/img/photos/dessert-01…12.jpg и ждут, пока Moji скажет, какой это десерт.
*/

window.MOJI_CONTACTS = {
  whatsapp: "79887770512",
  phoneDisplay: "+7 988 777-05-12",
};

window.CATEGORIES = {
  cakes: "Торты",
  tarts: "Тарты",
  rolls: "Рулеты и пироги",
  cups: "Трайфлы и тирамису",
  pieces: "Пирожные",
};

window.MENU = [
  { id: "milka", category: "cakes", name: "Торт «Милка»", price: 1700, unit: "торт" },
  { id: "snickers", category: "cakes", name: "Торт «Сникерс»", price: 1900, photo: "assets/img/photos/chocolate-nut-cake.jpg", featured: true, unit: "торт" },
  { id: "bliny", category: "cakes", name: "Торт блинный", price: 2200, unit: "торт" },
  { id: "carrot", category: "cakes", name: "Торт морковный", price: 2000, unit: "торт" },
  { id: "chocolate", category: "cakes", name: "Торт шоколадный", price: 1700, photo: "assets/img/photos/chocolate-strawberry-cake.jpg", featured: true, unit: "торт" },
  { id: "banana-choco", category: "cakes", name: "Торт банан-шоколад", price: 1700, unit: "торт" },
  { id: "custard", category: "cakes", name: "Торт заварной", price: 2400, unit: "торт" },
  { id: "milk-girl", category: "cakes", name: "Торт «Молочная девочка»", price: 1600, unit: "торт" },
  { id: "provence", category: "cakes", name: "Торт «Прованс»", price: 2000, unit: "торт" },
  { id: "frambini", category: "cakes", name: "Торт «Фрамбини»", price: 2200, unit: "торт" },
  { id: "kapriz", category: "cakes", name: "Каприз", price: 1200, unit: "торт" },
  { id: "pincher", category: "cakes", name: "Пинчер", price: 1200, unit: "торт" },

  { id: "raspberry-tart", category: "tarts", name: "Тарт малина", price: 1700, photo: "assets/img/photos/raspberry-tart.jpg", featured: true, unit: "тарт" },
  { id: "banoffee-tart", category: "tarts", name: "Тарт баноффи", price: 1800, unit: "тарт" },
  { id: "pomegranate-tart", category: "tarts", name: "Тарт гранат", price: 1700, unit: "тарт" },

  { id: "milk-pie", category: "rolls", name: "Молочный пирог", price: 1600, unit: "пирог" },
  { id: "meringue-roll", category: "rolls", name: "Меренговый рулет", price: 800, photo: "assets/img/photos/meringue-roll.jpg", unit: "рулет" },

  { id: "trifle-classic", category: "cups", name: "Трайфл классический", price: 350, unit: "шт" },
  { id: "trifle-snickers", category: "cups", name: "Трайфл сникерс", price: 350, unit: "шт" },
  { id: "trifle-frambini", category: "cups", name: "Трайфл фрамбини", price: 350, unit: "шт" },
  { id: "tiramisu", category: "cups", name: "Тирамису", price: 400, unit: "шт" },

  { id: "eclairs", category: "pieces", name: "Эклеры", price: 230, unit: "шт" },
  { id: "macarons", category: "pieces", name: "Макарунсы", price: 200, unit: "шт" },
  { id: "mochi", category: "pieces", name: "Моти-кейк", price: 350, photo: "assets/img/photos/mochi.jpg", featured: true, unit: "шт" },
];
