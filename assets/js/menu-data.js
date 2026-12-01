/*
  Меню кондитерской Moji — единственное место, где хранятся позиции, цены и контакты.
  Названия и цены от Moji (01.12.2026).

  Поля позиции:
    id        — уникальный латинский идентификатор
    category  — один из ключей CATEGORIES
    name      — название
    price     — цена в рублях (число)
    desc      — короткое описание (необязательно)
    unit      — за что цена: "кг", "шт", "торт" (необязательно; без него пишется просто цена)
    photo     — путь к фото (необязательно). Без фото показывается аккуратная плашка с логотипом
    featured  — true, чтобы показать на главной

  Фото у «Сникерса» и шоколадного торта подобраны по снимкам из Instagram — проверить.
  Остальным позициям нужны фото.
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
  { id: "milka", category: "cakes", name: "Торт «Милка»", price: 1700 },
  { id: "snickers", category: "cakes", name: "Торт «Сникерс»", price: 1900, photo: "assets/img/photos/chocolate-nut-cake.jpg", featured: true },
  { id: "bliny", category: "cakes", name: "Торт блинный", price: 2200 },
  { id: "carrot", category: "cakes", name: "Торт морковный", price: 2000 },
  { id: "chocolate", category: "cakes", name: "Торт шоколадный", price: 1700, photo: "assets/img/photos/chocolate-strawberry-cake.jpg", featured: true },
  { id: "banana-choco", category: "cakes", name: "Торт банан-шоколад", price: 1700 },
  { id: "custard", category: "cakes", name: "Торт заварной", price: 2400, featured: true },
  { id: "milk-girl", category: "cakes", name: "Торт «Молочная девочка»", price: 1600 },
  { id: "provence", category: "cakes", name: "Торт «Прованс»", price: 2000 },
  { id: "frambini", category: "cakes", name: "Торт «Фрамбини»", price: 2200 },
  { id: "kapriz", category: "cakes", name: "Каприз", price: 1200 },
  { id: "pincher", category: "cakes", name: "Пинчер", price: 1200 },

  { id: "raspberry-tart", category: "tarts", name: "Тарт малина", price: 1700, featured: true },
  { id: "banoffee-tart", category: "tarts", name: "Тарт баноффи", price: 1800 },
  { id: "pomegranate-tart", category: "tarts", name: "Тарт гранат", price: 1700 },

  { id: "milk-pie", category: "rolls", name: "Молочный пирог", price: 1600 },
  { id: "meringue-roll", category: "rolls", name: "Меренговый рулет", price: 800 },

  { id: "trifle-classic", category: "cups", name: "Трайфл классический", price: 350 },
  { id: "trifle-snickers", category: "cups", name: "Трайфл сникерс", price: 350 },
  { id: "trifle-frambini", category: "cups", name: "Трайфл фрамбини", price: 350 },
  { id: "tiramisu", category: "cups", name: "Тирамису", price: 400 },

  { id: "eclairs", category: "pieces", name: "Эклеры", price: 230 },
  { id: "macarons", category: "pieces", name: "Макарунсы", price: 200 },
  { id: "mochi", category: "pieces", name: "Моти-кейк", price: 350 },
];
