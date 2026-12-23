import { getFamily } from "@/data";
import { SKU_KIND_LABEL } from "@/domain/labels";
import type { AttributeValue, Sku, SkuKind, VerifiedStatus } from "@/domain/schemas";
import { num } from "./format";

export type CellView = { kind: "value" | "passport" | "na"; text: string; sub: string | null; alt: string | null };
export type RowView = {
  id: string; sku: string; sku_kind: SkuKind; kindLabel: string | null; name: string; family: string; familySlug: string; status: VerifiedStatus; conflicts: string[]; datasheet: string | null;
  dims: CellView; in: CellView; poles: CellView; icu: CellView; curve: CellView; ip: CellView;
};

const cell = (a: AttributeValue, text?: string): CellView => ({
  kind: a.status === "not_applicable" ? "na" : a.value === null ? "passport" : "value",
  text: a.value === null ? "" : (text ?? num(a.value)),
  sub: a.condition,
  alt: a.alternatives.map((x) => num(x.value)).join(", ") || null,
});

/** Габариты шкафа одной строкой. Если источники расходятся, рядом стоит второй вариант целиком. */
function dims(s: Sku): CellView {
  if (!s.enclosure) return { kind: "na", text: "", sub: null, alt: null };
  const list = [s.enclosure.width_mm, s.enclosure.height_mm, s.enclosure.depth_mm];
  if (list.every((a) => a.status === "not_applicable")) return { kind: "na", text: "", sub: null, alt: null };
  const line = (pick: (a: AttributeValue) => string | number | null) => list.map((a) => { const v = pick(a); return v === null ? "?" : num(v); }).join("×");
  return {
    kind: list.every((a) => a.value === null) ? "passport" : "value", text: line((a) => a.value), sub: null,
    alt: list.some((a) => a.alternatives.length) ? line((a) => a.alternatives[0]?.value ?? a.value) : null,
  };
}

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
    name: s.name, family: getFamily(s.family).name, familySlug: s.family, status: s.verified_status, conflicts: conflictLabels(s), datasheet: s.datasheet_id,
    dims: dims(s), in: current, poles: cell(s.poles), icu: cell(s.breaking_capacity_ka), curve: cell(s.curve_or_type), ip: cell(s.ip_rating),
  };
}
