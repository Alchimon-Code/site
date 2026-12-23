import { conflict, L, na, passport, val } from "@/data/attr";
import type { AttributeValue, Enclosure, Sku } from "@/domain/schemas";
import { NOT_SWITCHGEAR, sku } from "./build";

const E = {
  w: "Ширина", h: "Высота", d: "Глубина", entry: "Ввод кабелей", plinth: "Высота цоколя",
  access: "Доступ к стенкам", mass: "Масса", heat: "Рассеиваемая мощность", mod: "Модулей 17,5 мм",
} as const;

const enclosure = (e: Pick<Enclosure, "width_mm" | "height_mm" | "depth_mm"> & Partial<Enclosure>): Enclosure => ({
  cable_entry: passport(E.entry),
  plinth_height_mm: passport(E.plinth, "мм"),
  wall_access: passport(E.access),
  mass_kg: passport(E.mass, "кг"),
  heat_dissipation_w: passport(E.heat, "Вт", "Зависит от начинки и способа установки, нужен расчёт по ГОСТ IEC 61439-1."),
  modules: na(E.mod),
  ...e,
});

/* ---------- TwinSet: таблицы заказа, В×Ш×Г ---------- */

const T = "cat-twinset@06.2026";
const TWINSET: [string, string, number, number, number, number][] = [
  ["644500", "TG204W", 650, 550, 225, 96], ["644501", "TG206W", 950, 550, 225, 144], ["644502", "TG207W", 1100, 550, 225, 168],
  ["644503", "TG208W", 1250, 550, 225, 192], ["644504", "TG308W", 1250, 800, 225, 288], ["644505", "TG309W", 1400, 800, 225, 324],
  ["644506", "TL208W", 1250, 550, 275, 192], ["644507", "TL209W", 1400, 550, 275, 216], ["644508", "TW205W", 800, 550, 350, 120],
  ["644509", "TW306W", 950, 800, 350, 216],
  ["644550", "TG212F", 1850, 550, 225, 288], ["644552", "TG312F", 1850, 800, 225, 432], ["644555", "TG412F", 1850, 1050, 225, 576],
  ["644551", "TL212F", 1850, 550, 275, 288], ["644553", "TL312F", 1850, 800, 275, 432], ["644556", "TL412F", 1850, 1050, 275, 576],
  ["644554", "TW312F", 1850, 800, 350, 432], ["644557", "TW412F", 1850, 1050, 350, 576], ["644558", "TW512F", 1850, 1300, 350, 720],
];

const twinset: Sku[] = TWINSET.map(([code, model, h, w, d, mod]) => {
  const floor = model.endsWith("F");
  const tg206 = model === "TG206W";
  const dim = (label: string, v: number, other: number): AttributeValue =>
    tg206 ? conflict(label, v, "мм", T, [{ value: other, source_id: T, where: "таблица технических характеристик" }], { condition: "таблица заказа" }) : val(label, v, "мм", T);
  return sku({
    sku: code, sku_kind: "article", name: `TwinSet ${model}, шкаф ${floor ? "напольный" : "настенный"}`, family: "twinset", category: "enclosure", datasheet_id: "cat-twinset",
    rated_current_a: val(L.in, 1000, "А", T, { condition: "НКУ до 1000 А" }),
    ...NOT_SWITCHGEAR,
    ip_rating: val(L.ip, "IP55", null, T),
    mounting: val(L.mount, floor ? "напольный" : "настенный", null, T),
    enclosure: enclosure({
      width_mm: dim(E.w, w, 800),
      height_mm: dim(E.h, h, 650),
      depth_mm: val(E.d, d, "мм", T),
      modules: val(E.mod, mod, null, T),
      cable_entry: floor
        ? passport(E.entry)
        : val(E.entry, "верх, низ, бока", null, T, { note: "Сверху отверстия под фланцы, снизу и на боковых гранях отверстия закрыты заглушками." }),
      plinth_height_mm: floor
        ? val(E.plinth, 100, "мм", T, { note: "Цоколь заказывают отдельно. Можно поставить друг на друга 2–3 цоколя." })
        : na(E.plinth),
    }),
    specs: [
      val("Ударная прочность", "IK10, в зоне заглушек IK08", null, T),
      val("Класс защиты", "I или II", null, T),
      val("Корпус", "листовая сталь, RAL 7035", null, T),
      val("Температура среды", "от −5 до +40", "°C", T, { condition: "в помещении" }),
      val("Угол открывания двери", 180, "°", T),
    ],
    order_notes: [
      ...(tg206 ? ["В таблице заказа 950×550 мм, в таблице характеристик 650×800 мм. Вместимость 144 модуля соответствует 950×550."] : []),
      ...(floor ? ["Цоколь TZG/TZL/TZW, монтажные панели и пластроны в комплект шкафа не входят."] : []),
    ],
  });
});

const PLINTHS: [string, string, string, string][] = [
  ["644621", "TZG210-TS", "100 × 550 × 225", "TG, ширина 550"], ["644622", "TZG310-TS", "100 × 800 × 225", "TG, ширина 800"], ["644623", "TZG410-TS", "100 × 1050 × 225", "TG, ширина 1050"],
  ["644624", "TZL210-TS", "100 × 550 × 275", "TL, ширина 550"], ["644625", "TZL310-TS", "100 × 800 × 275", "TL, ширина 800"], ["644626", "TZL410-TS", "100 × 1050 × 275", "TL, ширина 1050"],
  ["644627", "TZW310-TS", "100 × 800 × 350", "TW, ширина 800"], ["644628", "TZW410-TS", "100 × 1050 × 350", "TW, ширина 1050"], ["644629", "TZW510-TS", "100 × 1300 × 350", "TW, ширина 1300"],
];

const plinths: Sku[] = PLINTHS.map(([code, model, dims, fit]) =>
  sku({
    sku: code, sku_kind: "article", name: `Цоколь ${model} для TwinSet`, family: "twinset", category: "accessory", datasheet_id: "cat-twinset",
    rated_current_a: na(L.in), ...NOT_SWITCHGEAR, ip_rating: na(L.ip), mounting: val(L.mount, "под шкаф", null, T),
    specs: [val("Габариты В×Ш×Г", dims, "мм", T), val("Совместимость", `TwinSet ${fit}`, null, T)],
  }),
);

const flange = sku({
  sku: "644600", sku_kind: "article", name: "Мембранный фланец TZ101-TS для TwinSet", family: "twinset", category: "accessory", datasheet_id: "cat-twinset",
  rated_current_a: na(L.in), ...NOT_SWITCHGEAR, ip_rating: val(L.ip, "IP55", null, T), mounting: val(L.mount, "без инструмента", null, T),
  specs: [val("Совместимость", "настенные и напольные TwinSet", null, T)],
});

/* ---------- Comfort ---------- */

const CF = "cat-comfort@11.2026";
const CA: [string, string, number, number, number][] = [
  ["644000", "CA13V-36M", 500, 300, 36], ["644001", "CA14V-48M", 650, 300, 48], ["644002", "CA15V-60M", 800, 300, 60], ["644003", "CA16V-72M", 950, 300, 72],
  ["644004", "CA23V-72M", 500, 550, 72], ["644005", "CA24V-96M", 650, 550, 96], ["644006", "CA25V-120M", 800, 550, 120], ["644007", "CA26V-144M", 950, 550, 144],
  ["644008", "CA27V-168M", 1100, 550, 168], ["644009", "CA28V-192M", 1250, 550, 192],
  ["644010", "CA34V-144M", 650, 800, 144], ["644011", "CA35V-180M", 800, 800, 180], ["644012", "CA36V-216M", 950, 800, 216], ["644013", "CA37V-252M", 1100, 800, 252],
  ["644014", "CA38V-288M", 1250, 800, 288], ["644015", "CA45V-240M", 800, 1050, 240],
];

const COMFORT_COMMON = {
  family: "comfort", category: "enclosure" as const, datasheet_id: "cat-comfort", sku_kind: "article" as const,
  rated_current_a: val(L.in, 125, "А", CF, { condition: "НКУ до 125 А" }),
  ...NOT_SWITCHGEAR,
};
const COMFORT_SPECS = [
  val("Класс защиты", "II, класс I с аксессуарами", null, CF),
  val("Шаг DIN-реек", 125, "мм", CF),
  val("Угол открывания двери", 120, "°", CF),
];

const comfortCA: Sku[] = CA.map(([code, model, h, w, mod]) =>
  sku({
    ...COMFORT_COMMON, sku: code, name: `Comfort ${model}, шкаф навесной`,
    ip_rating: val(L.ip, "IP44", null, CF), mounting: val(L.mount, "навесной", null, CF),
    enclosure: enclosure({
      width_mm: val(E.w, w, "мм", CF), height_mm: val(E.h, h, "мм", CF), depth_mm: val(E.d, 160, "мм", CF),
      modules: val(E.mod, mod, null, CF), plinth_height_mm: na(E.plinth),
    }),
    specs: COMFORT_SPECS,
  }),
);

/** [артикул, модель, В, Ш, модулей, вырез в стене В×Ш×Г] */
const CU: [string, string, number, number, number, string][] = [
  ["644100", "CU14V-48M", 714, 365, 48, "698 × 311 × 110"], ["644101", "CU15V-60M", 864, 365, 60, "848 × 311 × 110"], ["644102", "CU16V-72M", 1014, 365, 72, "998 × 311 × 110"],
  ["644103", "CU17V-84M", 1164, 365, 84, "1148 × 311 × 110"], ["644104", "CU18V-96M", 1314, 365, 96, "1298 × 311 × 110"],
  ["644105", "CU23V-72M", 564, 615, 72, "548 × 561 × 110"], ["644106", "CU24V-96M", 714, 615, 96, "698 × 561 × 110"], ["644107", "CU25V-120M", 864, 615, 120, "848 × 561 × 110"],
  ["644108", "CU26V-144M", 1014, 615, 144, "998 × 561 × 110"], ["644109", "CU27V-168M", 1164, 615, 168, "1148 × 561 × 110"], ["644110", "CU28V-192M", 1164, 615, 192, "1298 × 561 × 110"],
  ["644111", "CU34V-144M", 714, 865, 144, "698 × 811 × 110"], ["644112", "CU35V-180M", 864, 865, 180, "848 × 811 × 110"], ["644113", "CU36V-216M", 1014, 865, 216, "998 × 811 × 110"],
  ["644114", "CU37V-252M", 1164, 865, 252, "1148 × 811 × 110"], ["644115", "CU45V-240M", 864, 1115, 240, "848 × 1061 × 110"],
];
/** В таблице характеристик CU34–CU37 указано втрое меньше модулей, чем в обозначении. */
const CU_MODULES_TABLE: Record<string, number> = { "CU34V-144M": 48, "CU35V-180M": 60, "CU36V-216M": 72, "CU37V-252M": 84 };

const comfortCU: Sku[] = CU.map(([code, model, h, w, mod, cutout]) => {
  const tableModules = CU_MODULES_TABLE[model];
  return sku({
    ...COMFORT_COMMON, sku: code, name: `Comfort ${model}, шкаф встраиваемый`,
    ip_rating: conflict(L.ip, "IP30", null, CF, [{ value: "IP31", source_id: CF, where: "таблица заказа" }], { condition: "таблица характеристик", note: "Показано меньшее значение." }),
    mounting: val(L.mount, "встраиваемый", null, CF),
    enclosure: enclosure({
      width_mm: val(E.w, w, "мм", CF, { condition: "по раме" }),
      height_mm: model === "CU28V-192M"
        ? conflict(E.h, h, "мм", CF, [{ value: 1315, source_id: CF, where: "таблица характеристик, рама" }], { condition: "таблица заказа", note: "Повторяет высоту CU27V. Вырез в стене 1298 мм." })
        : val(E.h, h, "мм", CF, { condition: "по раме" }),
      depth_mm: val(E.d, 125, "мм", CF, { note: "Корпус 110 мм и рама 15 мм." }),
      modules: tableModules
        ? conflict(E.mod, mod, null, CF, [{ value: tableModules, source_id: CF, where: "таблица характеристик" }], { condition: "обозначение и таблица заказа" })
        : val(E.mod, mod, null, CF),
      cable_entry: val(E.entry, "сзади, сбоку", null, CF),
      plinth_height_mm: na(E.plinth),
    }),
    specs: [val("Вырез в стене В×Ш×Г", cutout, "мм", CF), ...COMFORT_SPECS],
  });
});

/* ---------- KUB: каркас «крыша–дно» + стойки ---------- */

const K = "cat-kub@11.2026";
const WIDTH_CODE: Record<number, string> = { 300: "30", 400: "40", 600: "60", 800: "80", 1000: "10", 1200: "12" };
const DEPTH_CODE: Record<number, string> = { 400: "40", 500: "50", 600: "60", 800: "80", 1000: "10" };
const KUB_FRAMES: [number, number][] = [
  ...[400, 600, 800, 1000].flatMap((w) => [400, 500, 600, 800, 1000].map((d): [number, number] => [w, d])),
  ...[400, 500, 600, 800].map((d): [number, number] => [1200, d]),
  ...[400, 500, 600, 800].map((d): [number, number] => [300, d]),
];

const kubFrames: Sku[] = KUB_FRAMES.map(([w, d]) =>
  sku({
    sku: `KK${WIDTH_CODE[w]}${DEPTH_CODE[d]}KN`, sku_kind: "article",
    name: w === 300 ? `KUB, кабельная секция ${w}×${d}` : `KUB, каркас ${w}×${d}: крыша, основание, цоколь`,
    family: "kub", category: "enclosure", datasheet_id: "cat-kub",
    rated_current_a: val(L.in, 3200, "А", K, { condition: "система до 3200 А" }),
    ...NOT_SWITCHGEAR,
    ip_rating: val(L.ip, "IP65", null, K, { condition: "ГОСТ 14254-2015, собранный шкаф" }),
    mounting: val(L.mount, "напольный", null, K),
    enclosure: enclosure({
      width_mm: val(E.w, w, "мм", K),
      depth_mm: val(E.d, d, "мм", K),
      height_mm: passport(E.h, "мм", "Определяется стойками: 1800, 2000 или 2200 мм (KM1800, KM2000, KM2200)."),
      cable_entry: val(E.entry, "низ", null, K, { note: "Через фланцы основания. Для ввода сверху каталог предлагает верхний кабельный контейнер." }),
      plinth_height_mm: val(E.plinth, 100, "мм", K, { note: "Есть исполнение 200 мм. Фланцы цоколя заказывают отдельно." }),
      wall_access: val(E.access, "сбоку и сзади", null, K),
    }),
    specs: [
      val("Ударная прочность", "IK10, с остеклённой дверью IK09", null, K),
      val("Каркас", "оцинкованный профиль 47×47 мм, перфорация 25 мм", null, K),
      val("Оболочка", "сталь от 1,5 мм, RAL 7035", null, K),
      val("Температура среды", "от −5 до +40", "°C", K, { condition: "в помещении" }),
      val("Стандарт", "ГОСТ IEC 61439-1-2013, ГОСТ IEC 61439-2-2015", null, K),
    ],
    order_notes: [
      "Это часть сборного шкафа. Отдельно заказывают стойки, двери, боковые и задние панели, фланец кабельных вводов.",
      ...(w === 1200 ? ["Основание шириной 1200 мм оснащено центральным элементом цоколя."] : []),
    ],
  }),
);

const kubPosts: Sku[] = [1800, 2000, 2200].map((h) =>
  sku({
    sku: `KM${h}`, sku_kind: "article", name: `KUB, стойки с петлями ${h} мм, комплект 4 шт.`, family: "kub", category: "accessory", datasheet_id: "cat-kub",
    rated_current_a: na(L.in), ...NOT_SWITCHGEAR, ip_rating: na(L.ip), mounting: val(L.mount, "каркас KUB", null, K),
    specs: [val("Высота", h, "мм", K), val("Совместимость", "каркасы KK…KN", null, K)],
  }),
);

export const ENCLOSURES: Sku[] = [...twinset, ...comfortCA, ...comfortCU, ...kubFrames];
export const ENCLOSURE_ACCESSORIES: Sku[] = [flange, ...plinths, ...kubPosts];
