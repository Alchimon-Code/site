import { conflict, L, na, val } from "@/data/attr";
import type { Sku } from "@/domain/schemas";
import { sku } from "./build";

/**
 * Источник: каталог BA47-MCB-S.pdf, таблицы «Информация для заказа».
 * Артикулы в таблицах идут подряд по строкам номинала, поэтому хранится первый код столбца.
 * Контрольные точки из каталога проверяются в tests/data.test.ts.
 */
const SRC = "cat-mcb-s@б-р";
const DS = "cat-mcb-s";
const DIN = val(L.mount, "DIN-рейка 35 мм", null, SRC);

const IN_63 = [1, 2, 3, 4, 6, 10, 16, 20, 25, 32, 40, 50, 63];
const POLES = ["1P", "2P", "3P", "4P"] as const;

const icn = (ka: number, std: string, u = "230/400 В") => val(L.icu, ka, "кА", SRC, { condition: `${u}, ${std}` });

const mcbS: Sku[] = POLES.flatMap((p, pi) =>
  IN_63.map((a, i) =>
    sku({
      sku: String(300053 + pi * 13 + i), sku_kind: "article",
      name: `ВА47 MCB-S ${p} C${a}`, family: "mcb-s", category: "mcb", datasheet_id: DS,
      rated_current_a: val(L.in, a, "А", SRC), poles: val(L.poles, p, null, SRC),
      breaking_capacity_ka: icn(6, "ГОСТ IEC 60898-1"), curve_or_type: val(L.curve, "C", null, SRC, { condition: "термомагнитный" }),
      mounting: DIN,
      specs: [
        val("Номинальное напряжение", p === "1P" ? "230/400" : "400", "В AC", SRC),
        val("Зажим", "лепестковый, кабель до 25 мм²", null, SRC),
        val("Ширина", "17,8 мм на полюс", null, SRC),
        val("Износостойкость", 4000, "циклов", SRC, { condition: "электромеханическая" }),
        val("Стандарт", "ГОСТ IEC 60898-1", null, SRC),
      ],
    }),
  ),
);

const mcbSL: Sku[] = POLES.flatMap((p, pi) =>
  (["B", "C", "D"] as const).flatMap((curve, ci) =>
    IN_63.map((a, i) =>
      sku({
        sku: `${300001 + ci * 52 + pi * 13 + i}L`, sku_kind: "article",
        name: `ВА47 MCB-SL ${p} ${curve}${a}`, family: "mcb-sl", category: "mcb", datasheet_id: DS,
        rated_current_a: val(L.in, a, "А", SRC), poles: val(L.poles, p, null, SRC),
        breaking_capacity_ka: icn(6, "ГОСТ IEC 60898-1", "240/415 В"),
        curve_or_type: val(L.curve, curve, null, SRC, { condition: "тепловой и электромагнитный" }),
        mounting: DIN,
        specs: [
          val("Номинальное напряжение", p === "1P" ? "240/415" : "415", "В AC", SRC),
          val("Зажим", "штыревой и винтовой, 1–25 мм²", null, SRC),
          val("Ширина", "17,8 мм на полюс", null, SRC),
          conflict("Износостойкость", 5000, "циклов", SRC,
            [{ value: 20000, source_id: SRC, where: "таблица MCB-SL" }],
            { condition: "сводная таблица серии", note: "В одном каталоге два значения. Показано меньшее." }),
          val("Стандарт", "ГОСТ IEC 60898-1", null, SRC),
        ],
      }),
    ),
  ),
);

/** Между 3P и 4P в нумерации каталога есть пропуск: коды 400478–400480 и 400493–400495 в таблице не приведены. */
const M120_START: Record<(typeof POLES)[number], number> = { "1P": 400469, "2P": 400472, "3P": 400475, "4P": 400481 };
const m120h: Sku[] = POLES.flatMap((p) =>
  (["C", "D"] as const).flatMap((curve, ci) =>
    [80, 100, 125].map((a, i) =>
      sku({
        sku: String(M120_START[p] + ci * 15 + i), sku_kind: "article",
        name: `ВА47 MCB-M120H ${p} ${curve}${a}`, family: "mcb-m120h", category: "mcb", datasheet_id: DS,
        rated_current_a: val(L.in, a, "А", SRC), poles: val(L.poles, p, null, SRC),
        breaking_capacity_ka: icn(10, "ГОСТ IEC 60947-2"),
        curve_or_type: val(L.curve, curve, null, SRC, { condition: "термомагнитный" }), mounting: DIN,
        specs: [
          val("Номинальное напряжение", p === "1P" ? "230/400" : "400", "В AC", SRC),
          val("Зажим", "кабель до 50 мм²", null, SRC),
          val("Ширина", "27 мм на полюс", null, SRC),
          val("Износостойкость", 20000, "циклов", SRC, { condition: "электрическая и механическая" }),
          conflict("Стандарт", "ГОСТ IEC 60947-2", null, SRC,
            [{ value: "ГОСТ IEC 60898-1", source_id: SRC, where: "сводная таблица серии" }],
            { condition: "таблица MCB-M120H и маркировка на корпусе" }),
        ],
      }),
    ),
  ),
);

const MCD_IN = [16, 20, 25, 40, 50, 63, 80, 100, 125];
const mcd: Sku[] = POLES.flatMap((p, pi) =>
  MCD_IN.map((a) =>
    sku({
      sku: `41${pi + 1}${String(a).padStart(3, "0")}`, sku_kind: "article",
      name: `ВА47 MCD ${p} ${a} А, выключатель нагрузки`, family: "mcd", category: "switch", datasheet_id: DS,
      rated_current_a: val(L.in, a, "А", SRC), poles: val(L.poles, p, null, SRC),
      breaking_capacity_ka: na(L.icu),
      curve_or_type: val(L.curve, "без расцепителя", null, SRC), mounting: DIN,
      specs: [
        val("Номинальное напряжение", "230/400", "В AC", SRC),
        val("Зажим", "кабель до 50 мм²", null, SRC),
        conflict("Износостойкость электрическая", 1500, "циклов", SRC,
          [{ value: 150000, source_id: SRC, where: "сводная таблица, строка «электромеханическая»" }],
          { condition: "таблица MCD" }),
        conflict("Стандарт", "ГОСТ IEC 60947-3", null, SRC,
          [{ value: "ГОСТ IEC 60947-2", source_id: SRC, where: "сводная таблица серии" }],
          { condition: "таблица MCD и маркировка на корпусе" }),
      ],
      order_notes: ["Не защищает от перегрузки и КЗ: аппарат защиты нужен выше по цепи."],
    }),
  ),
);

const IDN = [30, 100, 300];
const arp: Sku[] = (["B", "C", "D"] as const).flatMap((curve, ci) =>
  [6, 10, 16, 20, 25, 32].flatMap((a, i) =>
    IDN.map((idn, k) =>
      sku({
        sku: String(400800 + ci * 18 + i * 3 + k), sku_kind: "article",
        name: `ВА47 ARP 1P+N ${curve}${a} ${idn} мА, АВДТ`, family: "arp", category: "rcd", datasheet_id: DS,
        rated_current_a: val(L.in, a, "А", SRC), poles: val(L.poles, "1P+N", null, SRC),
        breaking_capacity_ka: icn(4.5, "ГОСТ IEC 61009-1", "230 В"),
        curve_or_type: val(L.curve, curve, null, SRC), mounting: DIN,
        specs: [
          val("Отключающий дифф. ток IΔn", idn, "мА", SRC),
          val("Тип по дифф. току", "AC", null, SRC),
          val("Дифференциальный расцепитель", "электронный", null, SRC),
          val("Номинальное напряжение", "230", "В AC", SRC),
          val("Зажим", "кабель до 10 мм²", null, SRC),
          val("Ширина", "35,6 мм", null, SRC),
          val("Стандарт", "ГОСТ IEC 61009-1", null, SRC),
        ],
        order_notes: ["Электронный расцепитель питается от контролируемой сети, поэтому при обрыве нуля дифзащита может не сработать. Если проект требует электромеханическую дифзащиту, этот аппарат не подходит."],
      }),
    ),
  ),
);

const vdn: Sku[] = (["2P", "4P"] as const).flatMap((p, pi) =>
  [16, 25, 32, 40, 63].flatMap((a, i) =>
    IDN.map((idn, k) =>
      sku({
        sku: String(400600 + pi * 15 + i * 3 + k), sku_kind: "article",
        name: `ВА47 VDN ${p} ${a} А ${idn} мА, УЗО`, family: "vdn", category: "rcd", datasheet_id: DS,
        rated_current_a: val(L.in, a, "А", SRC), poles: val(L.poles, p, null, SRC),
        breaking_capacity_ka: val(L.icu, 6, "кА", SRC, {
          condition: "Inc, условный ток КЗ",
          ...(a === 32 ? { note: "В строке Inc каталога перечислены 16, 25, 40, 63, 80 и 100 А; номинал 32 А не назван." } : {}),
        }),
        curve_or_type: val(L.curve, "без защиты от сверхтока", null, SRC, { condition: "по сводной таблице" }), mounting: DIN,
        specs: [
          val("Отключающий дифф. ток IΔn", idn, "мА", SRC),
          val("Тип по дифф. току", "AC", null, SRC),
          conflict("Дифференциальный расцепитель", "электромагнитный", null, SRC,
            [{ value: "электронный", source_id: SRC, where: "сводная таблица ARP/VDN" }],
            { condition: "таблица VDN", note: "От принципа действия зависит работа при обрыве нуля. До заказа запросите паспорт." }),
          val("Номинальное напряжение", p === "2P" ? "240" : "240/415", "В AC", SRC),
          val("Включающая способность Im", a === 63 ? 630 : 500, "А", SRC),
          val("Зажим", "кабель до 35 мм²", null, SRC),
          val("Ширина", p === "2P" ? "36 мм" : "72 мм", null, SRC),
          val("Стандарт", "ГОСТ IEC 61008-1", null, SRC),
        ],
        order_notes: ["УЗО не защищает от перегрузки и КЗ: последовательно нужен автоматический выключатель."],
      }),
    ),
  ),
);

const accessory = (code: string, name: string, forFamily: string): Sku =>
  sku({
    sku: code, sku_kind: "article", name, family: "mcb-accessories", category: "accessory", datasheet_id: DS,
    rated_current_a: na(L.in), poles: na(L.poles), breaking_capacity_ka: na(L.icu), curve_or_type: na(L.curve), ip_rating: na(L.ip),
    mounting: val(L.mount, "на выключатель", null, SRC),
    specs: [val("Совместимость", forFamily, null, SRC)],
  });

const accessories: Sku[] = [
  accessory("400550", "ДК AX MCB-S, дополнительный контакт", "MCB-S"),
  accessory("400551", "ДК AL MCB-S, сигнальный контакт", "MCB-S"),
  accessory("400552", "НР SHT MCB-S, независимый расцепитель 110–415 В AC", "MCB-S"),
  accessory("400553", "РМН UVT MCB-S, расцепитель мин./макс. напряжения 230 В AC", "MCB-S"),
  accessory("400550L", "ДК AX MCB-SL, дополнительный контакт", "MCB-SL"),
  accessory("400551L", "ДК AL MCB-SL, контакт аварийного срабатывания", "MCB-SL"),
  accessory("400552L", "НР SHT MCB-SL, независимый расцепитель 110–415 В AC", "MCB-SL"),
  accessory("400553L", "РМН UVT MCB-SL, расцепитель мин./макс. напряжения 230 В AC", "MCB-SL"),
  accessory("400554L", "ДК AX+SHT MCB-SL, контакт и независимый расцепитель", "MCB-SL"),
  accessory("400555L", "ДК AX+UVT MCB-SL, контакт и расцепитель напряжения", "MCB-SL"),
  accessory("400556L", "ДК AXL MCB-SL, комбинированный контакт", "MCB-SL"),
  accessory("400557L", "ДК AX2 MCB-SL, переключающий контакт", "MCB-SL"),
];

export const MODULAR: Sku[] = [...mcbS, ...mcbSL, ...m120h, ...mcd, ...arp, ...vdn, ...accessories];
