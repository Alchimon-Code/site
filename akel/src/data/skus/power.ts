import { conflict, L, passport, val } from "@/data/attr";
import type { AttributeValue, Sku } from "@/domain/schemas";
import { sku } from "./build";

/* ---------- ВАВ-С: каталог 12.2026, «Информация для заказа ВАВ-С» ---------- */

const C = "cat-vav-c@12.2026";
const CW = "web:vav-c";

type Frame = {
  af: string;
  icu: [string, number][];
  ics: [string, number][];
  icw: [string, number][];
  fixed3: string;
  draw3: string;
  loss: [string, string];
};

const F1600_65: Frame = { af: "1600AF", icu: [["415 В", 65], ["690 В", 42]], ics: [["415 В", 55], ["690 В", 35]], icw: [["415 В", 42], ["690 В", 35]], fixed3: "260 × 319,5 × 205,5", draw3: "268,5 × 352 × 303,5", loss: ["< 123,5", "< 331,5"] };
const F1600_70: Frame = { af: "1600AF", icu: [["415 В", 70], ["690 В", 50]], ics: [["415 В", 60], ["690 В", 45]], icw: [["415 В", 50], ["690 В", 42]], fixed3: "259 × 318 × 200,5", draw3: "282 × 351,5 × 305,5", loss: ["< 123,5", "< 331,5"] };
const F2500_65: Frame = { af: "2500AF", icu: [["415 В", 65], ["690 В", 55]], ics: [["415 В", 65], ["690 В", 55]], icw: [["415 В", 65], ["690 В", 55]], fixed3: "368 × 394 × 309,5", draw3: "375 × 432 × 400", loss: ["< 208", "< 380"] };
const F2500_85: Frame = { ...F2500_65, icu: [["415 В", 85], ["690 В", 65]], ics: [["415 В", 85], ["690 В", 65]], icw: [["415 В", 85], ["690 В", 65]] };
const F4000_LO: Frame = { af: "4000AF", icu: [["415 В", 100], ["690 В", 85]], ics: [["415 В", 100], ["690 В", 85]], icw: [["415 В", 100], ["690 В", 85]], fixed3: "428 × 393,5 × 300", draw3: "435 × 432 × 397,5", loss: ["< 650", "< 900"] };
const F4000_HI: Frame = { ...F4000_LO, icu: [["415 В", 85], ["690 В", 65]], ics: [["415 В", 85], ["690 В", 65]], icw: [["415 В", 85], ["690 В", 65]] };
const F1140: Frame = { ...F2500_65, icu: [["1140 В", 50], ["1000 В", 55], ["800 В", 60]], ics: [["1140 В", 50], ["1000 В", 55], ["800 В", 60]], icw: [["1140 В", 50], ["1000 В", 55], ["800 В", 60]] };

const NOMINAL_CODE: Record<number, string> = { 200: "02", 400: "04", 630: "06", 800: "08", 1000: "10", 1250: "13", 1600: "16", 2000: "20", 2500: "25", 3200: "32", 4000: "40" };

const rows = (label: string, pairs: [string, number][], src: string): AttributeValue[] =>
  pairs.map(([u, ka]) => val(`${label} при ${u}`, ka, "кА", src));

const RESET_NOTE = "Код коммутационного блока. Полный заказной код включает исполнение выводов, привод, катушки и расцепитель, например ВАВ-С16-70ВГ~ВВ M2KO1РТ2/EL 3P.";

/** Масса 1600AF в каталоге совпадает с массой ВАВ-Р 2000AF и вдвое больше, чем на странице серии. */
const MASS_1600: Record<string, (a: number) => { pdf: number; web: number }> = {
  "65": (a) => ({ pdf: 39, web: a <= 1000 ? 20 : 21 }),
  "70": (a) => ({ pdf: 40, web: a <= 630 ? 22 : 23 }),
};

function vavC(a: number, suffix: string, f: Frame): Sku {
  const code = NOMINAL_CODE[a];
  const [cond, icu] = f.icu[0]!;
  const derated = f === F4000_HI;
  const mass = MASS_1600[suffix]?.(a);
  const notes = [RESET_NOTE];
  if (f === F1600_65) notes.push("1600AF на 65 кА выпускают только с горизонтальными выводами, развернуть их нельзя. Для вертикального подключения нужна опция АВП.");
  if (a === 4000) notes.push("Аппараты на 4000 А выпускают только с вертикальными или передними выводами.");
  if (derated) notes.push("В обозначении указано 100 кА, а по таблице характеристик того же каталога для 3200–4000 А Icu = 85 кА при 415 В. Для проверки по току КЗ до получения паспорта берите 85 кА.");
  return sku({
    sku: `BAB-C${code}-${suffix}`, sku_kind: "order_block",
    name: `ВАВ-С ${f.af} ${a} А${suffix.startsWith("1140") ? ", до 1140 В" : ""}`, family: "vav-c", category: "acb", datasheet_id: "cat-vav-c",
    rated_current_a: val(L.in, a, "А", C),
    poles: val(L.poles, "3P, 4P", null, C),
    breaking_capacity_ka: derated
      ? conflict(L.icu, icu, "кА", C, [{ value: 100, source_id: C, where: "таблица «Информация для заказа» и обозначение" }], { condition: `Icu при ${cond}, таблица характеристик` })
      : val(L.icu, icu, "кА", C, { condition: `Icu при ${cond}` }),
    curve_or_type: val(L.curve, "LSIG", null, C, { condition: "расцепители РТ, РМ, РГ" }),
    ip_rating: val(L.ip, "IP30", null, C, { note: "IP40 при установке в шкаф с защитной дверью." }),
    mounting: val(L.mount, "стационарный, выкатной", null, C),
    specs: [
      val("Типоразмер", f.af, null, C),
      ...rows("Icu", f.icu.slice(1), C),
      ...rows("Ics", f.ics, C),
      ...rows("Icw 1 с", f.icw, C),
      val("Габариты Ш×В×Г, стационарный 3P", f.fixed3, "мм", C),
      val("Габариты Ш×В×Г, выкатной 3P", f.draw3, "мм", C),
      mass
        ? conflict("Масса, стационарный 3P", mass.pdf, "кг", C, [{ value: mass.web, source_id: CW, where: "таблица на странице серии" }])
        : val("Масса, стационарный 3P", f.af === "2500AF" ? 50 : a <= 2500 ? 59 : 60, "кг", C),
      val("Потери, стационарный", f.loss[0], "ВА", C, { condition: `наибольший ток ${f.af}, +40 °C` }),
      val("Потери, выкатной", f.loss[1], "ВА", C, { condition: `наибольший ток ${f.af}, +40 °C` }),
      val("Рабочая температура", "от −40 до +70", "°C", C),
    ],
    order_notes: notes,
  });
}

const IN_1600 = [200, 400, 630, 800, 1000, 1250, 1600];
const vavCAll: Sku[] = [
  ...IN_1600.map((a) => vavC(a, "65", F1600_65)),
  ...IN_1600.map((a) => vavC(a, "70", F1600_70)),
  ...[2000, 2500].map((a) => vavC(a, "65", F2500_65)),
  ...[2000, 2500].map((a) => vavC(a, "85", F2500_85)),
  ...[1000, 1250, 1600, 2000, 2500].map((a) => vavC(a, "100", F4000_LO)),
  ...[3200, 4000].map((a) => vavC(a, "100", F4000_HI)),
  ...[630, 800, 1000, 1250, 1600, 2000, 2500].map((a) => vavC(a, "1140-50", F1140)),
];

/* ---------- ВАВ-Р: на страницах серии названы только крайние модели ряда ---------- */

const P2 = "web:vav-p-2000";
const P4 = "web:vav-p-4000";

const vavP = (code: string, a: number, src: string, f: { af: string; icu: [string, number][]; icw: [string, number][]; fixed: string; draw: string; mass: number }): Sku =>
  sku({
    sku: code, sku_kind: "model", name: `ВАВ-Р ${f.af} ${a} А`, family: "vav-p", category: "acb", datasheet_id: "cat-vav-p",
    rated_current_a: val(L.in, a, "А", src),
    poles: val(L.poles, "3P, 4P", null, src),
    breaking_capacity_ka: val(L.icu, f.icu[0]![1], "кА", src, { condition: `Icu = Ics при ${f.icu[0]![0]}` }),
    curve_or_type: val(L.curve, "LSIG", null, "web:vav-p", { condition: "расцепители РТ, РМ, РГ" }),
    mounting: val(L.mount, "стационарный, выкатной", null, src),
    specs: [
      val("Типоразмер", f.af, null, src),
      ...rows("Icu", f.icu.slice(1), src),
      ...rows("Icw 1 с", f.icw, src),
      val("Габариты Ш×В×Г, стационарный 3P", f.fixed, "мм", src),
      val("Габариты Ш×В×Г, выкатной 3P", f.draw, "мм", src),
      val("Масса, стационарный 3P", f.mass, "кг", src),
    ],
    order_notes: ["Модель названа на странице серии как крайняя в ряду. Структуру заказного кода сверьте с каталогом ВАВ-Р 12.2026."],
  }, "needs_passport");

const P2000 = { af: "2000AF", icu: [["415 В", 80], ["690 В", 50]] as [string, number][], icw: [["415 В", 60], ["690 В", 40]] as [string, number][], fixed: "362 × 398 × 332", draw: "375 × 432 × 430" };
const P4000 = { af: "4000AF", icu: [["415 В", 100], ["690 В", 75], ["1000 В", 50]] as [string, number][], icw: [["415 В", 85], ["690 В", 75], ["1000 В", 50]] as [string, number][], fixed: "422 × 394 × 339", draw: "435 × 432 × 450" };

const vavPAll: Sku[] = [
  vavP("ВАВ-Р 06-80", 630, P2, { ...P2000, mass: 39 }),
  vavP("ВАВ-Р 20-80", 2000, P2, { ...P2000, mass: 41 }),
  vavP("ВАВ-Р 08-100", 800, P4, { ...P4000, mass: 59 }),
  vavP("ВАВ-Р 40-100", 4000, P4, { ...P4000, mass: 60 }),
];

/* ---------- ВА57: каталог 04.2026, таблица типоразмеров ---------- */

const V = "cat-va57@04.2026";

type Va57 = { type: string; af: string; icu415: number; icu690: number; series: number[]; dims: string; mass: number; poles: string; trip: string };
const VA57: Va57[] = [
  ...[50, 85].flatMap((k, i): Va57[] => [
    { type: `ТД100-${k}`, af: "160AF", icu415: k, icu690: [5, 8][i]!, series: [16, 20, 25, 32, 40, 50, 63, 80, 100], dims: "90 × 140 × 86", mass: 1.5, poles: "3P, 4P", trip: "НР, ТР" },
    { type: `ТД160-${k}`, af: "160AF", icu415: k, icu690: [5, 8][i]!, series: [125, 160], dims: "90 × 140 × 86", mass: 1.5, poles: "3P, 4P", trip: "НР, ТР" },
    { type: `ТС100-${k}`, af: "250AF", icu415: k, icu690: [10, 15][i]!, series: [40, 50, 63, 80, 100], dims: "105 × 160 × 86", mass: 2, poles: "3P, 4P", trip: "МР, ЭБ, ЭМ" },
    { type: `ТС160-${k}`, af: "250AF", icu415: k, icu690: [10, 15][i]!, series: [125, 160], dims: "105 × 160 × 86", mass: 2, poles: "3P, 4P", trip: "ТМ, МР, ЭБ, ЭМ" },
    { type: `ТС250-${k}`, af: "250AF", icu415: k, icu690: [10, 15][i]!, series: [200, 250], dims: "105 × 160 × 86", mass: 2, poles: "3P, 4P", trip: "НР, ТР, ТМ, МР, ЭБ, ЭМ" },
  ]),
  ...[65, 85].flatMap((k, i): Va57[] => [
    { type: `ТС400-${k}`, af: "630AF", icu415: k, icu690: [10, 20][i]!, series: [160, 250, 300, 400], dims: "140 × 260 × 110", mass: 5.4, poles: "3P, 4P", trip: "НР, ТР, ТМ, МР, ЭБ, ЭМ" },
    { type: `ТС630-${k}`, af: "630AF", icu415: k, icu690: [10, 20][i]!, series: [500, 630], dims: "140 × 260 × 110", mass: 5.4, poles: "3P, 4P", trip: "НР, ТР, ТМ, МР, ЭБ, ЭМ" },
  ]),
  { type: "ТС800-65", af: "800AF", icu415: 65, icu690: 10, series: [630, 800], dims: "210 × 320 × 135", mass: 15.1, poles: "3P, 4P", trip: "НР, ТР, ТМ, МР, ЭБ, ЭМ" },
  { type: "ТС800-100", af: "800AF", icu415: 100, icu690: 20, series: [630, 800], dims: "210 × 320 × 135", mass: 15.1, poles: "3P, 4P", trip: "НР, ТР, ТМ, МР, ЭБ, ЭМ" },
];

const va57All: Sku[] = VA57.map((t) =>
  sku({
    sku: `ВА57${t.type}`, sku_kind: "type_designation",
    name: `ВА57 ${t.af}, ряд ${t.series[0]}–${t.series.at(-1)} А`, family: "va57", category: "mccb", datasheet_id: "cat-va57",
    rated_current_a: val(L.in, t.series.at(-1)!, "А", V, { condition: "наибольший в ряду" }),
    rated_current_series_a: t.series,
    poles: val(L.poles, t.poles, null, V, t.type.startsWith("ТД160") ? { note: "Однополюсное исполнение 16–160 А есть только у ТД160." } : {}),
    breaking_capacity_ka: val(L.icu, t.icu415, "кА", V, { condition: "Icu = Ics при 380/415 В" }),
    curve_or_type: passport(L.curve, null, `Буквенный код расцепителя (${t.trip}) выбирают при заказе по таблице совместимости каталога.`),
    mounting: passport(L.mount, null, "Есть стационарное, втычное и выкатное исполнение; доступность для типоразмера уточняйте."),
    specs: [
      val("Типоразмер", t.af, null, V),
      val("Ряд номиналов", t.series.join(", "), "А", V, t.type.startsWith("ТС800") ? { note: "630 А поставляют только с расцепителем МР." } : {}),
      val("Icu при 660/690 В", t.icu690, "кА", V),
      val("Напряжение изоляции Ui", 750, "В", V),
      val("Импульсное напряжение Uimp", 8, "кВ", V),
      val("Габариты 3P", t.dims, "мм", V, { note: "Порядок размеров в каталоге не подписан, принят Ш×В×Г." }),
      val("Масса 3P", t.mass, "кг", V),
      val("Стандарт", "IEC 60947-2", null, V),
    ],
    order_notes: [
      "Это обозначение типа, а не артикул. Структура полного кода: ВА57ТД160-50НР1603СТ (тип, Icu, расцепитель, ток, полюса, исполнение).",
      "Коды заказа приведены на страницах 100–111 каталога ВА57 и в эту базу не перенесены.",
    ],
  }, "needs_passport"),
);

export const POWER: Sku[] = [...vavCAll, ...vavPAll, ...va57All];
