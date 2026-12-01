/*
  Меню кондитерской Moji — единственное место, где хранятся позиции, цены и контакты.

  Поля позиции:
    id        — уникальный латинский идентификатор
    category  — один из ключей CATEGORIES
    name      — название
    desc      — короткое описание
    price     — цена в рублях (число)
    unit      — за что цена: "кг", "шт", "порцию"
    photo     — путь к фото (необязательно). Без фото показывается аккуратная плашка с логотипом
    featured  — true, чтобы показать на главной

  ВНИМАНИЕ: названия угаданы по фото из Instagram, цены — примерные. Замените на настоящие.
*/

window.MOJI_CONTACTS = {
  whatsapp: "79887770512",
  phoneDisplay: "+7 988 777-05-12",
};

window.CATEGORIES = {
  cakes: "Торты",
  tarts: "Тарты",
  pieces: "Пирожные и десерты",
};

window.MENU = [
  { id: "choco-strawberry", category: "cakes", name: "Шоколадный торт с клубникой", desc: "Шоколадный бисквит, сливочный крем, карамель, свежая клубника", price: 2800, unit: "кг", photo: "assets/img/photos/chocolate-strawberry-cake.jpg", featured: true },
  { id: "choco-nut", category: "cakes", name: "Шоколадный торт с орехами", desc: "Шоколадный мусс, глазурь, карамелизированный орех", price: 2900, unit: "кг", photo: "assets/img/photos/chocolate-nut-cake.jpg", featured: true },
  { id: "mango", category: "cakes", name: "Манговый торт", desc: "Нежный бисквит, сливочный крем, много спелого манго", price: 2700, unit: "кг", photo: "assets/img/photos/mango-cake.jpg" },

  { id: "strawberry-tart", category: "tarts", name: "Тарт с клубникой", desc: "Песочная основа, ванильный крем, свежая клубника", price: 2200, unit: "шт", photo: "assets/img/photos/tarts.jpg", featured: true },
  { id: "blueberry-tart", category: "tarts", name: "Тарт с голубикой", desc: "Песочная основа, крем, голубика", price: 2300, unit: "шт", photo: "assets/img/photos/blueberry-tart.jpg" },

  { id: "pastries", category: "pieces", name: "Муссовые пирожные", desc: "Ассорти из фруктовых, ягодных и шоколадных пирожных", price: 350, unit: "шт", photo: "assets/img/photos/pastries.jpg", featured: true },
  { id: "chocolate-cup", category: "pieces", name: "Шоколадный десерт", desc: "Шоколадный крем, бисквит, фисташка", price: 390, unit: "шт", photo: "assets/img/photos/chocolate-cup.jpg" },
  { id: "dessert-to-go", category: "pieces", name: "Пирожное с собой", desc: "Кусочек торта в коробочке, чтобы взять в дорогу", price: 380, unit: "шт", photo: "assets/img/photos/dessert-to-go.jpg" },
  { id: "nut-brittle", category: "pieces", name: "Ореховый грильяж", desc: "Карамель и обжаренные орехи", price: 450, unit: "порцию", photo: "assets/img/photos/nut-brittle.jpg" },
];
