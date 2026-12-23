import type { SpecGroup } from "@/domain/schemas";
import type { LineInput } from "./rfq-draft";

export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;

export const IMPORT_FIELDS = ["requested", "name", "qty", "unit", "group", "project_rev", "note"] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];
export const FIELD_LABEL: Record<ImportField, string> = {
  requested: "Код", name: "Наименование", qty: "Количество", unit: "Единица", group: "Раздел", project_rev: "Редакция в проекте", note: "Примечание",
};
export type Mapping = Record<ImportField, number | null>;

/** Шаблоны заголовков в порядке приоритета. Покрывают форму 1 ГОСТ 21.110 и собственный экспорт. */
const HEADERS: Record<ImportField, RegExp[]> = {
  requested: [/код по проекту/, /артикул/, /заказной код/, /^тип/, /марка/, /обозначение/, /^код/, /sku/],
  name: [/наименование/, /описание/, /номенклатура/, /^name/],
  qty: [/^кол/, /количество/, /число единиц/, /qty/],
  unit: [/^ед/, /единица/, /unit/],
  group: [/раздел/, /группа/],
  project_rev: [/редакция в проекте/, /редакция/, /ревизия/],
  note: [/примечан/, /коммент/],
};

const NONE: Mapping = { requested: null, name: null, qty: null, unit: null, group: null, project_rev: null, note: null };
const clean = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

function mapHeader(row: string[]): Mapping {
  const cells = row.map(clean);
  const mapping = { ...NONE };
  const used = new Set<number>();
  for (const field of IMPORT_FIELDS) {
    for (const re of HEADERS[field]) {
      const i = cells.findIndex((c, idx) => !used.has(idx) && c.length < 120 && re.test(c));
      if (i >= 0) { mapping[field] = i; used.add(i); break; }
    }
  }
  return mapping;
}

/** Ищет строку заголовков среди первых 15: над таблицей часто стоит шапка проекта. Без заголовков — код, количество. */
export function detectMapping(rows: string[][]): { mapping: Mapping; headerRow: number | null } {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const mapping = mapHeader(rows[i]!);
    if ((mapping.requested !== null || mapping.name !== null) && mapping.qty !== null) return { mapping, headerRow: i };
  }
  const width = Math.max(0, ...rows.map((r) => r.length));
  return { mapping: { ...NONE, requested: 0, qty: width > 1 ? 1 : null }, headerRow: null };
}

export function parseGroup(s: string): SpecGroup | null {
  const t = clean(s);
  if (/зип.*(пнр|пуско)/.test(t)) return "spares_commissioning";
  if (/зип.*(2|два|двух)/.test(t)) return "spares_2y";
  if (/опци|монтаж/.test(t)) return "options";
  if (/основн/.test(t)) return "main";
  return null;
}

export function parseQty(s: string): number | null {
  const m = /^(\d[\d\s\u00A0]*(?:[.,]\d+)?)\s*(?:[а-яa-z.]*)$/i.exec(s.trim());
  const n = m ? Number(m[1]!.replace(/[\s\u00A0]/g, "").replace(",", ".")) : NaN;
  return n > 0 && n <= 1_000_000 ? n : null;
}

/** «04.2026», «2026-04», «4/2026» → «2026-04». Excel превращает «04.2026» в число 4,2026, поэтому ноль необязателен. */
export function parseRev(s: string): string | null {
  const t = s.trim();
  const a = /^(\d{1,2})[./-](\d{4})$/.exec(t);
  const b = /^(\d{4})[./-](\d{1,2})$/.exec(t);
  const [y, m] = a ? [a[2]!, a[1]!] : b ? [b[1]!, b[2]!] : ["", ""];
  return y && Number(m) >= 1 && Number(m) <= 12 ? `${y}-${m.padStart(2, "0")}` : null;
}

export type ImportResult = { lines: LineInput[]; headings: number; warnings: string[] };

export function readLines(rows: string[][], mapping: Mapping, headerRow: number | null): ImportResult {
  const lines: LineInput[] = [];
  const badQty: number[] = [];
  const badRev: number[] = [];
  let headings = 0;
  let section: SpecGroup = "main";
  const body = rows.slice(headerRow === null ? 0 : headerRow + 1);
  body.forEach((row, i) => {
    const n = i + (headerRow === null ? 1 : headerRow + 2);
    const at = (f: ImportField) => (mapping[f] === null ? "" : (row[mapping[f]] ?? "").trim());
    const [requested, name, rawQty] = [at("requested").slice(0, 200), at("name").slice(0, 500), at("qty")];
    // Строка с нумерацией граф «1 | 2 | 3 …» под шапкой ГОСТ 21.110.
    if (i === 0 && row.length > 3 && row.every((c, k) => c === String(k + 1))) return;
    if (!requested && !rawQty) {
      const title = name || row.find(Boolean) || "";
      if (title) { headings++; section = parseGroup(title) ?? section; }
      return;
    }
    if (!requested && !name) return;
    const qty = mapping.qty === null ? 1 : parseQty(rawQty);
    if (qty === null) badQty.push(n);
    const rawRev = at("project_rev");
    const rev = parseRev(rawRev);
    if (rawRev && !rev) badRev.push(n);
    const note = [at("note"), qty === null ? `Проверьте количество, в файле: «${rawQty || "пусто"}»` : ""].filter(Boolean).join(". ");
    lines.push({ requested, name, qty: qty ?? 1, unit: at("unit").slice(0, 20) || "шт.", group: parseGroup(at("group")) ?? section, project_rev: rev, note: note.slice(0, 1000) });
  });
  const warnings: string[] = [];
  if (badQty.length) warnings.push(`Количество не распознано, поставлено 1. Строки файла: ${badQty.slice(0, 20).join(", ")}${badQty.length > 20 ? " и другие" : ""}.`);
  if (badRev.length) warnings.push(`Редакция не распознана, нужен вид 04.2026. Строки файла: ${badRev.slice(0, 20).join(", ")}${badRev.length > 20 ? " и другие" : ""}.`);
  return { lines, headings, warnings };
}
