/*
  Меню кондитерской Moji — единственное место, где хранятся позиции и цены.

  Чтобы добавить или изменить десерт, отредактируйте массив MENU ниже:
    id        — уникальный латинский идентификатор
    category  — один из ключей CATEGORIES
    name      — название
    desc      — короткое описание (состав, вкус)
    price     — цена в рублях (число)
    unit      — за что цена: "шт", "кг", "порцию" и т.п. (читается как «за …»)
    icon      — иллюстрация, пока нет фото: cake, tart, eclair, cheesecake, cup, croissant, cookie, roll
    photo     — (необязательно) путь к фото, например "assets/img/medovik.jpg". Если указан, заменит иллюстрацию
    featured  — true, чтобы показать на главной в «Витрине»

  ВНИМАНИЕ: позиции и цены ниже — примерные заглушки. Замените их на настоящие.
*/

window.MOJI_CONTACTS = {
  whatsapp: "79887770512",
  phoneDisplay: "+7 988 777-05-12",
  address: "ул. Хизроева, 68а/1",
  addressNote: "вход с Агасиева, 31а",
  city: "Махачкала",
  hours: "Ежедневно с 9:00 до 21:00",
  instagram: "https://www.instagram.com/bkry.moji/",
};

window.CATEGORIES = {
  cakes: "Торты",
  tarts: "Тарты",
  pieces: "Пирожные",
  cups: "Десерты в стаканах",
  bakery: "Выпечка",
};

window.MENU = [
  { id: "medovik", category: "cakes", name: "Медовик", desc: "Тонкие медовые коржи, сметанный крем", price: 2400, unit: "кг", icon: "cake", featured: true },
  { id: "napoleon", category: "cakes", name: "Наполеон", desc: "Хрустящее слоёное тесто, заварной крем на ванили", price: 2300, unit: "кг", icon: "cake" },
  { id: "red-velvet", category: "cakes", name: "Красный бархат", desc: "Бисквит с какао, крем-чиз", price: 2600, unit: "кг", icon: "cake" },
  { id: "pistachio-raspberry", category: "cakes", name: "Фисташка — малина", desc: "Фисташковый бисквит, малиновое конфи, муссовый крем", price: 2900, unit: "кг", icon: "cake" },

  { id: "strawberry-tart", category: "tarts", name: "Тарт с клубникой", desc: "Песочная основа, ванильный крем, свежая клубника", price: 390, unit: "шт", icon: "tart", featured: true },
  { id: "lemon-tart", category: "tarts", name: "Лимонный тарт", desc: "Лимонный курд, итальянская меренга", price: 360, unit: "шт", icon: "tart" },
  { id: "chocolate-tart", category: "tarts", name: "Шоколадный тарт", desc: "Ганаш на тёмном шоколаде, солёная карамель", price: 380, unit: "шт", icon: "tart" },

  { id: "eclair-vanilla", category: "pieces", name: "Эклер ванильный", desc: "Заварное тесто, крем на ванили мадагаскарской", price: 250, unit: "шт", icon: "eclair", featured: true },
  { id: "eclair-pistachio", category: "pieces", name: "Эклер фисташковый", desc: "Фисташковый крем, дроблёная фисташка", price: 290, unit: "шт", icon: "eclair" },
  { id: "cheesecake", category: "pieces", name: "Чизкейк классический", desc: "Сливочный сыр, песочная крошка, ягодный соус", price: 330, unit: "порцию", icon: "cheesecake", featured: true },
  { id: "roll", category: "pieces", name: "Рулет с ягодами", desc: "Нежный бисквит, крем на сливках, сезонные ягоды", price: 280, unit: "порцию", icon: "roll" },

  { id: "mango-granola", category: "cups", name: "Гранола с манго", desc: "Йогурт, домашняя гранола, манго и фрукты", price: 320, unit: "шт", icon: "cup", featured: true },
  { id: "tiramisu", category: "cups", name: "Тирамису", desc: "Савоярди, кофе, крем маскарпоне", price: 350, unit: "шт", icon: "cup" },
  { id: "panna-cotta", category: "cups", name: "Панна-котта", desc: "Сливочная панна-котта, клубничный соус", price: 290, unit: "шт", icon: "cup" },

  { id: "croissant", category: "bakery", name: "Круассан", desc: "Сливочное масло, 27 слоёв", price: 190, unit: "шт", icon: "croissant" },
  { id: "croissant-almond", category: "bakery", name: "Круассан миндальный", desc: "Франжипан, лепестки миндаля", price: 260, unit: "шт", icon: "croissant" },
  { id: "cookie", category: "bakery", name: "Печенье с шоколадом", desc: "Тёмный шоколад, морская соль", price: 150, unit: "шт", icon: "cookie" },
];

/*
  Конструктор торта на главной. Цены за кг — примерные, замените на настоящие.
  tone — как выглядит слой на рисунке: light (светлый), sky (голубой), deep (тёмно-синий).
*/
window.CAKE_BUILDER = {
  sponges: [
    { id: "vanilla", name: "Ванильный", tone: "light", price: 2400 },
    { id: "choco", name: "Шоколадный", tone: "deep", price: 2600 },
    { id: "pistachio", name: "Фисташковый", tone: "sky", price: 2900 },
  ],
  creams: [
    { id: "cream", name: "Сливочный", tone: "light" },
    { id: "cheese", name: "Крем-чиз", tone: "sky" },
    { id: "ganache", name: "Шоколадный ганаш", tone: "deep" },
  ],
  decors: [
    { id: "berries", name: "Ягоды" },
    { id: "flowers", name: "Кремовые цветы" },
    { id: "sign", name: "Надпись" },
  ],
  weights: [1.5, 2, 3, 4],
};
