import type { Row } from "write-excel-file/universal";
import type { Sku } from "@/domain/schemas";
import { SKU_KIND_LABEL, VERIFIED_LABEL } from "@/domain/labels";
import type { CompareGroup } from "./compare";
import type { Cell } from "./csv";
import { attrText } from "./format";

/** Первая строка — шапка. Коды пишутся текстом, иначе Excel срежет ведущие нули. */
export const toSheet = (rows: Cell[][]): Row[] =>
  rows.map((r, i) => r.map((v) => (v === null || v === "" ? null
    : i === 0 ? { value: v, type: typeof v === "number" ? Number : String, fontWeight: "bold" as const, wrap: true, backgroundColor: "#CBD0CC" }
      : { value: v, type: typeof v === "number" ? Number : String, wrap: true, alignVertical: "top" as const })) as Row);

export const catalogRows = (rows: Sku[], familyName: (slug: string) => string, sourceUrl: (s: Sku) => string): Cell[][] => [
  ["Код", "Вид кода", "Наименование", "Серия", "In, А", "Полюса", "Отключающая способность", "Условие", "Характеристика", "Степень защиты", "Монтаж", "Статус данных", "Каталог"],
  ...rows.map((s): Cell[] => [
    s.sku, SKU_KIND_LABEL[s.sku_kind], s.name, familyName(s.family),
    typeof s.rated_current_a.value === "number" ? s.rated_current_a.value : attrText(s.rated_current_a),
    attrText(s.poles), attrText(s.breaking_capacity_ka), s.breaking_capacity_ka.condition ?? "", attrText(s.curve_or_type),
    attrText(s.ip_rating), attrText(s.mounting), VERIFIED_LABEL[s.verified_status], sourceUrl(s),
  ]),
];

const STATE = { same: "совпадает", diff: "различается", unknown: "нет данных для сравнения" } as const;

export const compareRows = (items: Sku[], groups: CompareGroup[]): Cell[][] => [
  ["Параметр", ...items.map((s) => s.sku), "Результат"],
  ["Статус данных", ...items.map((s) => VERIFIED_LABEL[s.verified_status]), ""],
  ...groups.flatMap((g) => [
    [g.title, ...items.map(() => ""), ""] as Cell[],
    ...g.rows.map((r): Cell[] => [
      r.label, ...r.cells.map((c) => (c ? `${attrText(c)}${c.condition ? ` [${c.condition}]` : ""}` : "нет в источнике")), STATE[r.state],
    ]),
  ]),
];
