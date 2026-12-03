/*
  Данные сайта Moji: контакты, категории и меню. Этот файл пишет админка (admin.html):
  менять его руками не нужно, но можно.

  Поля позиции: id, category (ключ CATEGORIES), name, price (₽), desc и unit (необязательно),
  photo (путь к фото, без него — плашка с логотипом), featured (на главной),
  soldout (сегодня нет, можно заказать заранее), hidden (скрыто с сайта).
*/

window.MOJI_CONTACTS = {
  "whatsapp": "79887770512",
  "phoneDisplay": "+7 988 777-05-12",
  "address": "Махачкала, ул. Хизроева, 68а/1",
  "entrance": "вход с Агасиева, 31а",
  "addressShort": "Хизроева, 68а/1",
  "hours": "Каждый день с 9:00 до 21:00",
  "instagram": "https://www.instagram.com/bkry.moji/"
};

window.CATEGORIES = {
  cakes: "Торты",
  tarts: "Тарты",
  rolls: "Рулеты и пироги",
  cups: "Трайфлы и тирамису",
  pieces: "Пирожные",
};

window.MENU = [
  { id: "milka", category: "cakes", name: "Торт «Милка»", price: 1700, unit: "торт", photo: "assets/img/photos/dessert-07.jpg" },
  { id: "snickers", category: "cakes", name: "Торт «Сникерс»", price: 1900, unit: "торт", photo: "assets/img/photos/chocolate-nut-cake.jpg", featured: true },
  { id: "bliny", category: "cakes", name: "Торт блинный", price: 2200, unit: "торт" },
  { id: "carrot", category: "cakes", name: "Торт морковный", price: 2000, unit: "торт" },
  { id: "chocolate", category: "cakes", name: "Торт шоколадный", price: 1700, unit: "торт", photo: "assets/img/photos/chocolate-strawberry-cake.jpg", featured: true },
  { id: "banana-choco", category: "cakes", name: "Торт банан-шоколад", price: 1700, unit: "торт" },
  { id: "custard", category: "cakes", name: "Торт заварной", price: 2400, unit: "торт" },
  { id: "milk-girl", category: "cakes", name: "Торт «Молочная девочка»", price: 1600, unit: "торт" },
  { id: "provence", category: "cakes", name: "Торт «Прованс»", price: 2000, unit: "торт" },
  { id: "frambini", category: "cakes", name: "Торт «Фрамбини»", price: 2200, unit: "торт" },
  { id: "kapriz", category: "cakes", name: "Каприз", price: 1200, unit: "торт" },
  { id: "pincher", category: "cakes", name: "Пинчер", price: 1200, unit: "торт", photo: "assets/img/photos/dessert-12.jpg" },

  { id: "raspberry-tart", category: "tarts", name: "Тарт малина", price: 1700, unit: "тарт", photo: "assets/img/photos/raspberry-tart.jpg", featured: true },
  { id: "banoffee-tart", category: "tarts", name: "Тарт баноффи", price: 1800, unit: "тарт" },
  { id: "pomegranate-tart", category: "tarts", name: "Тарт гранат", price: 1700, unit: "тарт" },

  { id: "milk-pie", category: "rolls", name: "Молочный пирог", price: 1600, unit: "пирог" },
  { id: "meringue-roll", category: "rolls", name: "Меренговый рулет", price: 800, unit: "рулет", photo: "assets/img/photos/meringue-roll.jpg" },

  { id: "trifle-classic", category: "cups", name: "Трайфл классический", price: 350, unit: "шт" },
  { id: "trifle-snickers", category: "cups", name: "Трайфл сникерс", price: 350, unit: "шт" },
  { id: "trifle-frambini", category: "cups", name: "Трайфл фрамбини", price: 350, unit: "шт" },
  { id: "tiramisu", category: "cups", name: "Тирамису", price: 400, unit: "шт" },

  { id: "eclairs", category: "pieces", name: "Эклеры", price: 230, unit: "шт" },
  { id: "macarons", category: "pieces", name: "Макарунсы", price: 200, unit: "шт" },
  { id: "mochi", category: "pieces", name: "Моти-кейк", price: 350, unit: "шт", photo: "assets/img/photos/mochi.jpg", featured: true },
];
