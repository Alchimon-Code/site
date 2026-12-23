import type { Metadata } from "next";
import Link from "next/link";
import { CompareAdd } from "@/components/compare/compare-add";
import { Attr } from "@/components/ui/attr";
import { Icon, type IconName } from "@/components/ui/icon";
import { Thumb } from "@/components/ui/product-photo";
import { PrintButton } from "@/components/ui/print-button";
import { VerifiedMark } from "@/components/ui/status";
import { getFamily, getSku } from "@/data";
import type { RawParams } from "@/lib/catalog-query";
import { compareSkus, type RowState } from "@/lib/compare";
import { COMPARE_MAX } from "@/lib/limits";
import { conflictLabels } from "@/lib/row-view";

export const metadata: Metadata = { title: "Сравнение" };

const SIGN: Record<RowState, { sign: IconName; text: string; row: string }> = {
  same: { sign: "equal", text: "совпадает", row: "" },
  diff: { sign: "differs", text: "различается", row: "[&>*]:bg-amber-soft!" },
  unknown: { sign: "unknown", text: "нет данных для сравнения", row: "" },
};

export default async function ComparePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams;
  const asked = [...new Set([params.id ?? []].flat())];
  const found = asked.flatMap((id) => getSku(id) ?? []);
  const items = found.slice(0, COMPARE_MAX);
  const lost = asked.length - found.length;
  const onlyDiff = params.diff === "1";
  const ids = items.map((s) => s.id);
  const href = (list: string[], diff = onlyDiff) => {
    const q = new URLSearchParams(list.map((id) => ["id", id]));
    if (diff) q.set("diff", "1");
    return q.size ? `/compare?${q}` : "/compare";
  };
  const groups = compareSkus(items);
  const rows = groups.flatMap((g) => g.rows);
  const count = (s: RowState) => rows.filter((r) => r.state === s).length;
  const exportHref = (f: string) => `/api/compare/export?${new URLSearchParams([...ids.map((id) => ["id", id]), ["format", f]])}`;

  return (
    <div className="shell py-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1>Сравнение</h1>
          {items.length > 1 && <p className="mt-2 text-muted">Различается: <span className="font-semibold text-ink">{count("diff")}</span>, совпадает: <span className="font-semibold text-ink">{count("same")}</span>, нет данных: <span className="font-semibold text-ink">{count("unknown")}</span></p>}
        </div>
        {items.length > 1 && (
          <div className="flex flex-wrap gap-2 print:hidden">
            <Link href={href(ids, !onlyDiff)} className="btn btn-ink" scroll={false}>{onlyDiff ? "Показать все параметры" : "Только различия"}</Link>
            <a className="btn" href={exportHref("csv")} download>CSV</a><a className="btn" href={exportHref("xlsx")} download>XLSX</a><PrintButton />
          </div>
        )}
      </div>
      <CompareAdd ids={ids} onlyDiff={onlyDiff} />
      {lost > 0 && <p className="note mt-3" role="status">Позиций из ссылки нет в базе: {lost}. Остальные показаны.</p>}
      {found.length > COMPARE_MAX && <p className="note mt-3" role="status">Показаны первые {COMPARE_MAX} позиций из {found.length}.</p>}
      {items.length === 0 && (
        <p className="surface mt-6 px-6 py-10">Добавьте код выше или отметьте позиции в <Link href="/catalog" className="link">каталоге</Link>. Сравнить можно до {COMPARE_MAX} позиций.</p>
      )}
      {items.length > 0 && (
        <div className={`grid-scroll mt-6 ${items.length < 5 ? "grid-flow" : ""}`} tabIndex={0} role="region" aria-label="Таблица сравнения">
          <table className="grid-table" style={{ minWidth: `${13 + items.length * 13}rem` }}>
            <thead>
              <tr>
                <th scope="col" className="pin w-44 sm:w-60">Параметр</th>
                {items.map((s) => (
                  <th key={s.id} scope="col" className="min-w-48">
                    <Thumb slug={s.family} name={getFamily(s.family).name} className="mb-2 size-16 sm:size-20" />
                    <Link href={`/catalog/${s.id}`} className="code block text-base text-ink">{s.sku}</Link>
                    <span className="block font-normal">{s.name}</span>
                    <Link href={href(ids.filter((id) => id !== s.id))} scroll={false} className="link link-tap font-normal print:hidden">Убрать<span className="sr-only"> {s.sku}</span></Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row" className="pin font-normal">Статус данных</th>{items.map((s) => <td key={s.id}><VerifiedMark status={s.verified_status} about={conflictLabels(s)} /></td>)}</tr>
              <tr><th scope="row" className="pin font-normal">Серия</th>{items.map((s) => <td key={s.id}>{getFamily(s.family).name}</td>)}</tr>
            </tbody>
            {groups.map((g) => {
              const shown = onlyDiff && items.length > 1 ? g.rows.filter((r) => r.state === "diff") : g.rows;
              return shown.length > 0 && (
                <tbody key={g.title}>
                  <tr className="group-row"><th className="pin" scope="rowgroup">{g.title}</th><td colSpan={items.length} /></tr>
                  {shown.map((r) => (
                    <tr key={r.label} className={items.length > 1 ? SIGN[r.state].row : ""}>
                      <th scope="row" className="pin font-normal">
                        {items.length > 1 && <span className={r.state === "diff" ? "mr-2 text-amber" : "mr-2 text-control"} title={SIGN[r.state].text}><Icon name={SIGN[r.state].sign} className="inline size-3.5" /><span className="sr-only">{SIGN[r.state].text}: </span></span>}
                        {r.label}
                      </th>
                      {r.cells.map((c, i) => (
                        <td key={ids[i]}>
                          {c ? <Attr a={c} /> : <span className="text-muted">нет в источнике</span>}
                          {c?.condition && <span className="block text-2xs text-muted">{c.condition}</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
      )}
      {items.length > 1 && <p className="mt-5 max-w-[90ch] text-sm text-muted">Совпадение параметров не делает позиции взаимозаменяемыми. Условия испытаний, габариты и присоединения проверьте по паспортам обоих изделий.</p>}
    </div>
  );
}
