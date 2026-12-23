import { getFamily } from "@/data";
import { SKU_KIND_LABEL } from "@/domain/labels";
import type { AttributeValue, Sku, SkuKind, VerifiedStatus } from "@/domain/schemas";
import { num } from "./format";

export type CellView = { kind: "value" | "passport" | "na"; text: string; sub: string | null; alt: string | null };
export type RowView = {
  id: string; sku: string; sku_kind: SkuKind; kindLabel: string | null; name: string; family: string; status: VerifiedStatus; conflicts: string[]; datasheet: string | null;
  in: CellView; poles: CellView; icu: CellView; curve: CellView; ip: CellView;
};

const cell = (a: AttributeValue, text?: string): CellView => ({
  kind: a.status === "not_applicable" ? "na" : a.value === null ? "passport" : "value",
  text: a.value === null ? "" : (text ?? num(a.value)),
  sub: a.condition,
  alt: a.alternatives.map((x) => num(x.value)).join(", ") || null,
});

/** Какие параметры расходятся: «масса» и «отключающая способность» требуют разной осторожности. */
export const conflictLabels = (s: Sku): string[] =>
  [s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting, ...(s.enclosure ? Object.values(s.enclosure) : []), ...s.specs]
    .filter((a) => a.status === "conflict").map((a) => a.label);

/** В клиентскую таблицу уходит только то, что она рисует, а не вся запись с источниками. */
export function toRowView(s: Sku): RowView {
  const series = s.rated_current_series_a;
  const current = series.length > 1 ? { ...cell(s.rated_current_a, `${series[0]}–${series.at(-1)}`), sub: "ряд" } : cell(s.rated_current_a);
  return {
    id: s.id, sku: s.sku, sku_kind: s.sku_kind, kindLabel: s.sku_kind === "article" ? null : SKU_KIND_LABEL[s.sku_kind],
    name: s.name, family: getFamily(s.family).name, status: s.verified_status, conflicts: conflictLabels(s), datasheet: s.datasheet_id,
    in: current, poles: cell(s.poles), icu: cell(s.breaking_capacity_ka), curve: cell(s.curve_or_type), ip: cell(s.ip_rating),
  };
}
