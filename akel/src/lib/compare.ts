import type { AttributeValue, Sku } from "@/domain/schemas";
import { num } from "./format";

/** same — у всех одно и то же; diff — значения разные; unknown — у части нет данных, вывод делать нельзя. */
export type RowState = "same" | "diff" | "unknown";
export type CompareRow = { label: string; cells: (AttributeValue | null)[]; state: RowState };
export type CompareGroup = { title: string; rows: CompareRow[] };

/** Условие входит в ключ: 6 кА по IEC 60898-1 и 6 кА по IEC 60947-2 — разные величины. */
const key = (a: AttributeValue): string =>
  [a.value === null ? "" : num(a.value), a.unit ?? "", a.condition ?? "", ...a.alternatives.map((x) => num(x.value))].join("|").toLowerCase();

function state(cells: (AttributeValue | null)[]): RowState {
  const known = cells.filter((c): c is AttributeValue => c !== null && c.status !== "needs_passport" && c.status !== "not_applicable");
  if (new Set(known.map(key)).size > 1) return "diff";
  // «Не применяется» рядом со значением — это уже различие, а не нехватка данных.
  if (known.length && cells.some((c) => c?.status === "not_applicable")) return "diff";
  return known.length === cells.length || cells.every((c) => c?.status === "not_applicable") ? "same" : "unknown";
}

const main = (s: Sku) => [s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting];

export function compareSkus(items: Sku[]): CompareGroup[] {
  const build = (lists: AttributeValue[][]): CompareRow[] => {
    const labels = [...new Set(lists.flatMap((l) => l.map((a) => a.label)))];
    return labels.map((label) => {
      const cells = lists.map((l) => l.find((a) => a.label === label) ?? null);
      return { label, cells, state: state(cells) };
    });
  };
  const groups: CompareGroup[] = [{ title: "Основные параметры", rows: build(items.map(main)) }];
  if (items.some((s) => s.enclosure)) groups.push({ title: "Шкаф", rows: build(items.map((s) => (s.enclosure ? Object.values(s.enclosure) : []))) });
  groups.push({ title: "Остальные параметры", rows: build(items.map((s) => s.specs)) });
  return groups
    .map((g) => ({ ...g, rows: g.rows.filter((r) => r.cells.some((c) => c && c.status !== "not_applicable")) }))
    .filter((g) => g.rows.length > 0);
}
