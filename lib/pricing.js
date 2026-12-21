/* ============================================================================
   ALCHIMON · pricing.js — источники истины для заказа:
   каталог из 20 программ (alchimonstore.ru, v5.1.0), тарифы (1 ПК),
   комплект, генерация лицензионного ключа Ed25519-стиля.
   ========================================================================== */

/** Каталог: id → карточка. Цены в рублях (без НДС, УСН). */
const PRODUCTS = {
  smetazen: { no: '01', name: 'СметаПТО: Акты и Сметы', p: { d30: 690, y1: 1990, perp: 3990 } },
  electrozen: { no: '02', name: 'ЭлектроЩит: Схемы ПУЭ', p: { d30: 690, y1: 1990, perp: 3890 } },
  teplozen: { no: '03', name: 'ТеплоРасчёт: Отопление и ОВиК', p: { d30: 690, y1: 1990, perp: 3890 } },
  ventzen: { no: '04', name: 'ВентПроект: Воздухообмен и Аэродинамика', p: { d30: 690, y1: 1990, perp: 3890 } },
  vodozen: { no: '05', name: 'ВодоКанал: Баланс ВК и Гидравлика', p: { d30: 690, y1: 1990, perp: 3890 } },
  pozharzen: { no: '06', name: 'ПожарПроект: Категории и Эвакуация', p: { d30: 690, y1: 1990, perp: 3890 } },
  skladzen: { no: '07', name: 'СкладЛогист: Адресный склад и Погрузка', p: { d30: 590, y1: 1790, perp: 3590 } },
  trudzen: { no: '08', name: 'ОхранаТруда: СИЗ и СУОТ', p: { d30: 590, y1: 1790, perp: 3590 } },
  ecozen: { no: '09', name: 'ЭкологОтчёт: Отходы и 2-ТП', p: { d30: 590, y1: 1790, perp: 3590 } },
  metrozen: { no: '10', name: 'Метролог: Поверка и АРШИН', p: { d30: 590, y1: 1790, perp: 3590 } },
  rknzen: { no: '11', name: 'ПерсДанные: Защита 152-ФЗ', p: { d30: 590, y1: 1790, perp: 3490 } },
  kadrzen: { no: '12', name: 'КадрыТабель: Графики, РВ и Отпуска', p: { d30: 490, y1: 1490, perp: 2990 } },
  zakupzen: { no: '13', name: 'ГосЗакупки: Расчёт 44-ФЗ', p: { d30: 590, y1: 1690, perp: 3290 } },
  doczen: { no: '14', name: 'ДокументБизнес: Счета и Договоры', p: { d30: 390, y1: 1290, perp: 2590 } },
  arhivzen: { no: '15', name: 'АрхивПоиск: Документы и Описи', p: { d30: 490, y1: 1490, perp: 2990 } },
  transzen: { no: '16', name: 'АвтоПарк: Путевые листы и ГСМ', p: { d30: 590, y1: 1790, perp: 3490 } },
  sellerzen: { no: '17', name: 'ТоргМаркет: Маркировка и Маржа', p: { d30: 490, y1: 1490, perp: 2990 } },
  ordzen: { no: '18', name: 'РекламМаркировка: Токены и Сбор 3%', p: { d30: 490, y1: 1490, perp: 2990 } },
  rutubezen: { no: '19', name: 'МедиаСтудия: Видео и Конвертер 4K', p: { d30: 390, y1: 1190, perp: 2490 } },
  deskzen: { no: '20', name: 'ПорядокПК: Файлы и Архивы', p: { d30: 290, y1: 890, perp: 1790 } }
};

/** Тарифы (срок лицензии на 1 ПК). */
const PLANS = [
  { id: 'd30', label: '30 дней', hint: 'испытать ритуал' },
  { id: 'y1', label: '1 год', hint: 'рабочий выбор' },
  { id: 'perp', label: 'бессрочно', hint: 'навсегда' }
];

/** Комплект всех 20 программ (бессрочно). */
const BUNDLE = { id: 'bundle20', name: 'Комплект 20 программ (бессрочно)', price: 49900, standalone: 66900, save: 17000 };

const RUB = '₽';

function listProducts() {
  return Object.keys(PRODUCTS).map(function (id) {
    return Object.assign({ id: id }, PRODUCTS[id]);
  });
}

function formatPrice(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ' + RUB;
}

/** Итог по заказу: { ok, error, productName, termLabel, price, total }. */
function calculateTotal(order) {
  const product = PRODUCTS[order.productId];
  if (!product) return { ok: false, error: 'Продукт не найден' };
  const plan = PLANS.find((p) => p.id === order.term);
  if (!plan) return { ok: false, error: 'Не выбран тариф' };
  const price = product.p[order.term];
  if (!price) return { ok: false, error: 'Тариф недоступен' };
  return {
    ok: true,
    productId: order.productId,
    productName: product.name,
    term: order.term,
    termLabel: plan.label,
    price: price,
    total: price
  };
}

function calculateBundleTotal() {
  return {
    ok: true,
    productId: BUNDLE.id,
    productName: BUNDLE.name,
    term: 'perp',
    termLabel: 'бессрочно',
    price: BUNDLE.price,
    total: BUNDLE.price
  };
}

/** Лицензионный ключ в стиле магазина: ALCH-XXXX-XXXX-XXXX. */
function makeLicenseKey() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const chunk = () => Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  return 'ALCH-' + chunk() + '-' + chunk() + '-' + chunk();
}

function makeOrderId() {
  return 'ORD-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Date.now().toString(36).slice(-4).toUpperCase();
}

module.exports = {
  PRODUCTS,
  PLANS,
  BUNDLE,
  listProducts,
  formatPrice,
  calculateTotal,
  calculateBundleTotal,
  makeLicenseKey,
  makeOrderId
};
