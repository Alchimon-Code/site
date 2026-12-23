import { COVERAGE_LABEL, GROUP_LABEL } from "@/domain/labels";
import type { RfqDraft } from "@/domain/schemas";
import { num, revText } from "@/lib/format";
import { HEADER_LABEL, numbered, revisionWarning } from "@/lib/rfq-draft";

/** Печатная форма: только таблица, без полей ввода. */
export function SpecPrint({ draft }: { draft: RfqDraft }) {
  const filled = (Object.keys(HEADER_LABEL) as (keyof typeof HEADER_LABEL)[]).filter((k) => draft.header[k]);
  return (
    <div className="hidden print:block">
      <h1>Спецификация к заявке</h1>
      <dl className="my-3 grid grid-cols-[auto_1fr_auto_1fr] gap-x-3">{filled.map((k) => <div key={k} className="contents"><dt>{HEADER_LABEL[k]}</dt><dd>{draft.header[k]}</dd></div>)}</dl>
      <table className="grid-table">
        <thead><tr>{["Поз.", "Наименование", "Код по проекту", "Подобрано АКЭЛ", "Ед.", "Кол.", "Статус", "Ред. проекта", "Отклонения и примечания"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        {numbered(draft.lines).filter((g) => g.lines.length).map((g) => (
          <tbody key={g.group}>
            <tr className="group-row"><th colSpan={9} scope="rowgroup">{g.index}. {GROUP_LABEL[g.group]}</th></tr>
            {g.lines.map(({ pos, line: l }) => (
              <tr key={l.id}>
                <td className="font-mono">{pos}</td><td>{l.name}</td><td className="font-mono">{l.requested}</td><td className="font-mono">{l.match?.sku ?? "—"}</td><td>{l.unit}</td><td className="font-mono">{num(l.qty)}</td>
                <td>{COVERAGE_LABEL[l.coverage]}</td><td className="font-mono">{l.project_rev ? revText(l.project_rev) : ""}</td>
                <td>{[l.tail && `Не проверено исполнение: ${l.tail}.`, revisionWarning(l), l.coverage === "needs_deviation" && l.deviation, l.note].filter(Boolean).join(" ")}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
