import { COVERAGE_LABEL, GROUP_LABEL } from "@/domain/labels";
import { rfqHeaderSchema, type RfqDraft, type RfqHeader, type SpecGroup, type SpecLine } from "@/domain/schemas";
import type { Cell } from "./csv";
import { revText } from "./format";
import type { MatchResult } from "./match";

export const GROUPS = Object.keys(GROUP_LABEL) as SpecGroup[];

export const EMPTY_HEADER: RfqHeader = rfqHeaderSchema.parse({
  company: "", inn: "", person: "", email: "", phone: "", project: "", project_code: "", delivery: "", deadline: "", comment: "",
});
export const EMPTY_DRAFT: RfqDraft = { version: 1, header: EMPTY_HEADER, lines: [] };

export type LineInput = Pick<SpecLine, "requested" | "name" | "qty"> & Partial<Pick<SpecLine, "group" | "unit" | "project_rev" | "note">>;

/** Что автоматический подбор меняет в строке. Наименование, введённое пользователем, не перезаписывается. */
export function applyMatch(line: Pick<SpecLine, "name">, m: MatchResult): Pick<SpecLine, "match" | "tail" | "coverage" | "deviation" | "name"> {
  switch (m.kind) {
    case "exact":
    case "block":
      return { match: m.brief, tail: m.tail || null, coverage: "matched", deviation: "", name: line.name || m.brief.name };
    case "cross":
      return { match: null, tail: null, coverage: "needs_deviation", deviation: `Замена: ${m.cross.to_code}. ${m.cross.deviations.join(" ")}`, name: line.name };
    case "none":
      return { match: null, tail: null, coverage: "needs_analog", deviation: "", name: line.name };
  }
}

/** Повторный подбор после правки кода. Текст, который ввёл пользователь, сохраняется, подставленный автоматически обновляется. */
export function rematchPatch(line: SpecLine, m: MatchResult): Partial<SpecLine> {
  const autoName = line.name === "" || line.name === line.match?.name;
  const autoDeviation = line.deviation === "" || line.deviation.startsWith("Замена: ");
  const { name, deviation, ...rest } = applyMatch({ name: "" }, m);
  return { ...rest, ...(autoName ? { name } : {}), ...(autoDeviation ? { deviation } : {}) };
}

export const makeLine = (input: LineInput, m: MatchResult): SpecLine => ({
  id: crypto.randomUUID(), group: input.group ?? "main", requested: input.requested, qty: input.qty,
  unit: input.unit || "шт.", project_rev: input.project_rev ?? null, note: input.note ?? "",
  ...applyMatch({ name: input.name }, m),
});

/** Предупреждение, если проект выпущен по другой редакции каталога. */
export function revisionWarning(line: SpecLine): string | null {
  const now = line.match?.datasheet_date;
  if (!line.project_rev || !now || line.project_rev === now) return null;
  return line.project_rev < now
    ? `В проекте редакция ${revText(line.project_rev)}, действует ${revText(now)}. Сверьте параметры и габариты.`
    : `В проекте редакция ${revText(line.project_rev)}, а в базе последняя ${revText(now)}. Проверьте дату или запросите новый каталог.`;
}

/** Номер внутри раздела: «2.3» — третья позиция второго раздела. */
export function numbered(lines: SpecLine[]): { group: SpecGroup; index: number; lines: { pos: string; line: SpecLine }[] }[] {
  return GROUPS.map((group, g) => ({
    group, index: g + 1,
    lines: lines.filter((l) => l.group === group).map((line, i) => ({ pos: `${g + 1}.${i + 1}`, line })),
  }));
}

/** Порядок граф следует форме 1 ГОСТ 21.110: позиция, наименование, тип, код, поставщик, единица, количество, примечание. */
export const SPEC_COLUMNS = [
  "Поз.", "Раздел", "Наименование", "Код по проекту", "Подобрано", "Остаток кода не проверен", "Поставщик", "Ед. изм.", "Кол.",
  "Статус подбора", "Редакция в проекте", "Действующая редакция", "Отклонения", "Примечание",
] as const;

export function specRows(draft: RfqDraft): Cell[][] {
  return [
    [...SPEC_COLUMNS],
    ...numbered(draft.lines).flatMap((g) => g.lines.map(({ pos, line: l }): Cell[] => [
      pos, GROUP_LABEL[l.group], l.name, l.requested, l.match?.sku ?? "", l.tail ?? "", l.match ? "АКЭЛ" : "", l.unit, l.qty,
      COVERAGE_LABEL[l.coverage], l.project_rev ? revText(l.project_rev) : "", l.match?.datasheet_date ? revText(l.match.datasheet_date) : "",
      l.coverage === "needs_deviation" ? l.deviation : "", l.note,
    ])),
  ];
}

export const HEADER_LABEL: Record<keyof RfqHeader, string> = {
  company: "Организация", inn: "ИНН", person: "Контактное лицо", email: "Электронная почта", phone: "Телефон",
  project: "Объект", project_code: "Шифр проекта", delivery: "Место поставки", deadline: "Срок ответа", comment: "Комментарий",
};

export const headerRows = (h: RfqHeader): Cell[][] => (Object.keys(HEADER_LABEL) as (keyof RfqHeader)[]).map((k) => [HEADER_LABEL[k], h[k]]);

export const deviationRows = (draft: RfqDraft): Cell[][] => [
  ["Поз.", "Код по проекту", "Предложено", "Отклонения", "Согласовано (подпись, дата)"],
  ...numbered(draft.lines).flatMap((g) => g.lines.filter(({ line }) => line.coverage === "needs_deviation")
    .map(({ pos, line }): Cell[] => [pos, line.requested, line.match?.sku ?? "", line.deviation, ""])),
];

/** Что помешает менеджеру посчитать заявку. */
export function draftIssues(draft: RfqDraft): string[] {
  const { header: h, lines } = draft;
  const issues: string[] = [];
  if (!lines.length) issues.push("Добавьте хотя бы одну позицию.");
  if (!h.company.trim()) issues.push("Укажите организацию.");
  if (!h.email.trim() && !h.phone.trim()) issues.push("Укажите почту или телефон для ответа.");
  if (h.email.trim() && !/^\S+@\S+\.\S+$/.test(h.email.trim())) issues.push("Проверьте адрес почты.");
  if (h.inn.trim() && !/^(\d{10}|\d{12})$/.test(h.inn.trim())) issues.push("В ИНН должно быть 10 или 12 цифр.");
  const empty = lines.filter((l) => l.coverage === "needs_deviation" && !l.deviation.trim()).length;
  if (empty) issues.push(`Опишите отклонения: не заполнено строк — ${empty}.`);
  return issues;
}

