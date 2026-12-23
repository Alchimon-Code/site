"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { catalogHref, toParams, type CatalogQuery, type FacetKey, type FacetOption, type SortKey } from "@/lib/catalog-params";
import { plural } from "@/lib/format";
import type { CellView, RowView } from "@/lib/row-view";
import { PrintButton } from "../ui/print-button";
import { moveByRow } from "../ui/rove";
import { VerifiedMark } from "../ui/status";
import { FilterPanel } from "./filter-panel";
import { SelectionBar } from "./selection-bar";

function Cell({ c, mono = true }: { c: CellView; mono?: boolean }) {
  if (c.kind === "na") return <span className="text-muted"><span aria-hidden>—</span><span className="sr-only">не применяется</span></span>;
  if (c.kind === "passport") return <span className="text-muted" title="Требует подтверждения по паспорту">по паспорту</span>;
  return (
    <>
      <span className={mono ? "font-mono" : ""}>{c.text}</span>
      {c.alt && <span className="font-mono text-red"><span aria-hidden> ≠ </span><span className="sr-only">, в другом источнике </span>{c.alt}</span>}
      {c.sub && <span className="block text-2xs text-muted">{c.sub}</span>}
    </>
  );
}

function SortHead({ query, k, children, onGo }: { query: CatalogQuery; k: SortKey; children: string; onGo: (href: string) => void }) {
  const on = query.sort === k;
  const href = catalogHref(query, on && query.desc ? { sort: null, desc: false } : { sort: k, desc: on });
  return (
    <th scope="col" aria-sort={on ? (query.desc ? "descending" : "ascending") : "none"} className={k === "sku" ? "pin pl-9!" : ""}>
      <Link href={href} scroll={false} className="underline decoration-line-strong underline-offset-2 hover:decoration-ink" onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); onGo(href);
      }}>{children}</Link>
      <span aria-hidden>{on ? (query.desc ? " ↓" : " ↑") : ""}</span>
    </th>
  );
}

type Props = { query: CatalogQuery; facets: Record<FacetKey, FacetOption[]>; total: number; pages: number; rows: RowView[] };

export function CatalogView({ query, facets, total, pages, rows }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // Флажок отмечается сразу, не дожидаясь ответа сервера.
  const [shown, setShown] = useOptimistic(query);
  const [selected, setSelected] = useState<ReadonlyMap<string, RowView>>(new Map());

  const go = (href: string, next?: CatalogQuery) => start(() => { if (next) setShown(next); router.push(href, { scroll: false }); });
  const apply = (next: CatalogQuery) => go(catalogHref(next), next);
  const toggle = (r: RowView) => setSelected((old) => {
    const next = new Map(old);
    if (!next.delete(r.id)) next.set(r.id, r);
    return next;
  });
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected((old) => {
    const next = new Map(old);
    for (const r of rows) if (allOnPage) next.delete(r.id); else next.set(r.id, r);
    return next;
  });
  const params = toParams({ ...query, page: 1 });
  const exportHref = (format: string) => { const p = new URLSearchParams(params); p.set("format", format); return `/api/catalog/export?${p}`; };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1>Каталог</h1>
          <p role="status" className="text-muted">
            {pending ? "Обновление списка…" : <><span className="font-mono text-ink">{total}</span> {plural(total, "позиция", "позиции", "позиций")}{pages > 1 && `, страница ${query.page} из ${pages}`}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {total > 0 && <><a className="btn" href={exportHref("csv")} download>CSV</a><a className="btn" href={exportHref("xlsx")} download>XLSX</a><PrintButton /></>}
        </div>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] print:block">
        <FilterPanel query={shown} facets={facets} onApply={apply} />
        <div className="busy min-w-0" aria-busy={pending}>
          {rows.length === 0 ? <NoMatches query={query} onApply={apply} /> : (
            <div className="grid-scroll" tabIndex={0} role="region" aria-label="Позиции каталога">
              <table className="grid-table min-w-[62rem]">
                <thead>
                  <tr>
                    <SortHead query={query} k="sku" onGo={go}>Код</SortHead>
                    <th scope="col">Наименование</th>
                    <SortHead query={query} k="in" onGo={go}>In, А</SortHead>
                    <th scope="col">Полюса</th>
                    <SortHead query={query} k="icu" onGo={go}>Откл. способность, кА</SortHead>
                    <th scope="col">Характеристика</th>
                    <th scope="col">IP</th>
                    <th scope="col">Статус данных</th>
                  </tr>
                </thead>
                <tbody onKeyDown={moveByRow}>
                  {rows.map((r) => (
                    <tr key={r.id} className={selected.has(r.id) ? "[&>*]:bg-blue-soft!" : "hover:[&>*]:bg-panel"}>
                      <th scope="row" className="pin font-normal">
                        <span className="flex gap-3">
                          <input type="checkbox" className="check mt-px print:hidden" aria-label={`Выбрать ${r.sku}`} checked={selected.has(r.id)} onChange={() => toggle(r)} />
                          <span>
                            <Link href={`/catalog/${r.id}`} prefetch={false} className="font-mono font-medium whitespace-nowrap text-blue hover:underline">{r.sku}</Link>
                            {r.kindLabel && <span className="block text-2xs whitespace-nowrap text-muted">{r.kindLabel}</span>}
                          </span>
                        </span>
                      </th>
                      <td className="min-w-52">{r.name}<span className="block text-2xs text-muted">{r.family}</span></td>
                      <td className="whitespace-nowrap"><Cell c={r.in} /></td>
                      <td className="whitespace-nowrap"><Cell c={r.poles} /></td>
                      <td className="min-w-32"><Cell c={r.icu} /></td>
                      <td className="min-w-36"><Cell c={r.curve} mono={r.curve.text.length < 5} /></td>
                      <td><Cell c={r.ip} /></td>
                      <td className="min-w-40"><VerifiedMark status={r.status} about={r.conflicts} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <button type="button" className="btn-text" onClick={toggleAll}>{allOnPage ? "Снять выбор на странице" : "Выбрать все на странице"}</button>
              {pages > 1 && (
                <nav aria-label="Страницы" className="flex gap-1">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <Link key={p} href={catalogHref(query, { page: p })} prefetch={false} aria-current={p === query.page ? "page" : undefined}
                      className={`grid size-9 place-items-center rounded-sm border font-mono ${p === query.page ? "border-ink bg-ink text-white" : "border-line-strong hover:bg-panel"}`}>{p}</Link>
                  ))}
                </nav>
              )}
            </div>
          )}
        </div>
      </div>
      {selected.size > 0 && <SelectionBar rows={[...selected.values()]} onClear={() => setSelected(new Map())} />}
    </>
  );
}

function NoMatches({ query, onApply }: { query: CatalogQuery; onApply: (q: CatalogQuery) => void }) {
  const filtered = toParams({ ...query, q: "", sort: null, page: 1 }).size > 0;
  const empty = { ...query, facets: { cat: [], family: [], poles: [], curve: [], ip: [], status: [] }, inMin: null, inMax: null, icuMin: null, page: 1 };
  return (
    <div className="border border-line-strong px-4 py-6">
      <h2>{query.q ? <>По запросу «{query.q}» ничего не найдено</> : "Нет позиций с такими параметрами"}</h2>
      <p className="mt-1 max-w-[70ch]">
        {filtered ? "Снимите часть фильтров. Позиции, у которых параметр не указан в каталоге, под фильтр по нему не попадают." : "Проверьте код. Если это аппарат другого производителя, добавьте его в заявку: аналог подберёт инженер."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {filtered && <button type="button" className="btn" onClick={() => onApply(empty)}>Сбросить фильтры</button>}
        {query.q && <button type="button" className="btn" onClick={() => onApply({ ...query, q: "" })}>Убрать запрос</button>}
        {query.q && <Link className="btn" href={`/rfq?code=${encodeURIComponent(query.q)}`}>Добавить в заявку</Link>}
      </div>
    </div>
  );
}
