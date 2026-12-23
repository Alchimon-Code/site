import type { AttributeValue } from "@/domain/schemas";

/** Число в русской записи: запятая, без разделителя тысяч (так номиналы пишут в каталогах). */
export const num = (v: string | number): string => (typeof v === "number" ? String(v).replace(".", ",") : v);

export const PASSPORT_TEXT = "Требует подтверждения по паспорту";

/** Значение одной строкой для экспорта и сравнения. Расхождение не скрывается. */
export function attrText(a: AttributeValue): string {
  if (a.status === "not_applicable") return "—";
  if (a.value === null) return PASSPORT_TEXT;
  const unit = a.unit ? ` ${a.unit}` : "";
  const alt = a.alternatives.map((x) => `${num(x.value)}${unit}`).join("; ");
  return `${num(a.value)}${unit}${alt ? ` (в другом источнике: ${alt})` : ""}`;
}

const MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];

/** «2026-12» → «декабрь 2026». */
export function monthText(ym: string): string {
  const [y, m] = ym.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

/** «2026-12» → «12.2026», как в обозначениях редакций. */
export const revText = (ym: string): string => ym.split("-").reverse().join(".");

export const dateText = (iso: string): string => iso.split("-").reverse().join(".");

export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 100;
  if (d > 10 && d < 20) return many;
  const u = n % 10;
  return u === 1 ? one : u > 1 && u < 5 ? few : many;
}
