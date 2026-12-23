"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { catalogHref, FACET_KEYS, toParams, type CatalogQuery, type FacetKey, type FacetOption, type SortKey } from "@/lib/catalog-params";
import { plural } from "@/lib/format";
import type { CellView, RowView } from "@/lib/row-view";
import { Icon } from "../ui/icon";
import { PrintButton } from "../ui/print-button";
import { Thumb } from "../ui/product-photo";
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
      {c.alt && <span className="font-mono text-amber">{" "}<Icon name="differs" className="inline size-3" />{" "}<span className="sr-only">, в другом источнике </span>{c.alt}</span>}
      {c.sub && <span className="block text-2xs text-muted">{c.sub}</span>}
    </>
  );
}

function SortHead({ query, k, children, onGo }: { query: CatalogQuery; k: SortKey; children: string; onGo: (href: string) => void }) {
  const on = query.sort === k;
  const href = catalogHref(query, on && query.desc ? { sort: null, desc: false } : { sort: k, desc: on });
  return (
    <th scope="col" aria-sort={on ? (query.desc ? "descending" : "ascending") : "none"} className={`whitespace-nowrap ${k === "sku" ? "pin" : ""}`}>
      <Link href={href} scroll={false} className="inline-flex min-h-6 items-center whitespace-nowrap text-ink transition-colors hover:text-accent" onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); onGo(href);
      }}>{children}</Link>
      <Icon name={on ? (query.desc ? "down" : "up") : "sort"} className={`ml-1 inline size-3.5 ${on ? "text-accent" : "text-control"}`} />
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

  /** Столбец, который не относится ни к одной строке страницы, не показывается: у шкафов нет полюсов и Icu. */
  const has = (k: "dims" | "poles" | "icu" | "curve") => rows.some((r) => r[k].kind !== "na");
  return (
    <div className="shell py-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1>Каталог</h1>
          <p role="status" className="mt-2 text-muted">
            {pending ? "Обновление списка…" : <><span className="font-semibold text-ink">{total}</span> {plural(total, "позиция", "позиции", "позиций")}{pages > 1 && `, страница ${query.page} из ${pages}`}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {total > 0 && <><a className="btn" href={exportHref("xlsx")} download><Icon name="download" className="size-4.5" />XLSX</a><a className="btn" href={exportHref("csv")} download>CSV</a><PrintButton /></>}
        </div>
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-4 lg:mt-8 lg:grid-cols-[15.5rem_minmax(0,1fr)] print:block">
        <FilterPanel query={shown} facets={facets} onApply={apply} />
        <div className="busy min-w-0" aria-busy={pending}>
          <ActiveFilters query={shown} facets={facets} onApply={apply} />
          {rows.length === 0 ? <NoMatches query={query} onApply={apply} /> : (
            <>
              <ul className="divide-y divide-line border-y border-line md:hidden print:hidden">
                {rows.map((r) => <Card key={r.id} r={r} checked={selected.has(r.id)} onToggle={() => toggle(r)} />)}
              </ul>
              <div className="grid-scroll grid-flow-wide hidden md:block print:block" tabIndex={0} role="region" aria-label="Позиции каталога">
                <table className="grid-table min-w-[56rem]">
                  <thead>
                    <tr>
                      <SortHead query={query} k="sku" onGo={go}>Код</SortHead>
                      <SortHead query={query} k="in" onGo={go}>In, А</SortHead>
                      {has("dims") && <th scope="col">Ш×В×Г, мм</th>}
                      {has("poles") && <th scope="col">Полюса</th>}
                      {(has("icu") || query.sort === "icu") && <SortHead query={query} k="icu" onGo={go}>Icu/Icn, кА</SortHead>}
                      {has("curve") && <th scope="col">Характеристика</th>}
                      <th scope="col">IP</th>
                      <th scope="col">Данные</th>
                    </tr>
                  </thead>
                  <tbody onKeyDown={moveByRow}>
                    {rows.map((r) => (
                      <tr key={r.id} className={selected.has(r.id) ? "[&>*]:bg-select!" : "hover:[&>*]:bg-panel"}>
                        <th scope="row" className="pin font-normal">
                          <span className="flex min-w-64 items-center gap-3">
                            <input type="checkbox" className="check print:hidden" aria-label={`Выбрать ${r.sku}`} checked={selected.has(r.id)} onChange={() => toggle(r)} />
                            <Thumb slug={r.familySlug} name={r.family} />
                            <span>
                              <Link href={`/catalog/${r.id}`} prefetch={false} className="code">{r.sku}</Link>
                              <span className="block max-w-72 text-xs text-muted">{r.name}</span>
                              {r.kindLabel && <span className="block text-2xs text-muted">{r.kindLabel}</span>}
                            </span>
                          </span>
                        </th>
                        <td className="whitespace-nowrap"><Cell c={r.in} /></td>
                        {has("dims") && <td className="whitespace-nowrap"><Cell c={r.dims} /></td>}
                        {has("poles") && <td className="whitespace-nowrap"><Cell c={r.poles} /></td>}
                        {(has("icu") || query.sort === "icu") && <td className="min-w-28"><Cell c={r.icu} /></td>}
                        {has("curve") && <td className="min-w-32"><Cell c={r.curve} mono={r.curve.text.length < 5} /></td>}
                        <td><Cell c={r.ip} /></td>
                        <td className="min-w-40"><VerifiedMark status={r.status} about={r.conflicts} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {rows.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <button type="button" className="btn-text" onClick={toggleAll}>{allOnPage ? "Снять выбор на странице" : "Выбрать все на странице"}</button>
              {pages > 1 && (
                <nav aria-label="Страницы" className="flex gap-1">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <Link key={p} href={catalogHref(query, { page: p })} prefetch={false} aria-current={p === query.page ? "page" : undefined}
                      className={`grid size-10 place-items-center rounded-md text-sm font-medium transition-colors ${p === query.page ? "bg-ink text-white" : "hover:bg-panel"}`}>{p}</Link>
                  ))}
                </nav>
              )}
            </div>
          )}
        </div>
      </div>
      {selected.size > 0 && <SelectionBar rows={[...selected.values()]} onClear={() => setSelected(new Map())} />}
    </div>
  );
}

function NoMatches({ query, onApply }: { query: CatalogQuery; onApply: (q: CatalogQuery) => void }) {
  const filtered = toParams({ ...query, q: "", sort: null, page: 1 }).size > 0;
  const empty = { ...query, facets: { cat: [], family: [], poles: [], curve: [], ip: [], status: [] }, inMin: null, inMax: null, icuMin: null, page: 1 };
  return (
    <div className="surface px-6 py-10">
      <h2>{query.q ? <>По запросу «{query.q}» ничего не найдено</> : "Нет позиций с такими параметрами"}</h2>
      <p className="mt-2 max-w-[70ch] text-muted">
        {filtered ? "Снимите часть фильтров. Позиции, у которых параметр не указан в каталоге, под фильтр по нему не попадают." : "Проверьте код. Если это аппарат другого производителя, добавьте его в заявку: аналог подберёт инженер."}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {filtered && <button type="button" className="btn btn-ink" onClick={() => onApply(empty)}>Сбросить фильтры</button>}
        {query.q && <button type="button" className="btn bg-white" onClick={() => onApply({ ...query, q: "" })}>Убрать запрос</button>}
        {query.q && <Link className="btn btn-ink" href={`/rfq?code=${encodeURIComponent(query.q)}`}>Добавить в заявку</Link>}
      </div>
    </div>
  );
}

/** Строка каталога на телефоне: главные параметры без горизонтальной прокрутки. */
function Card({ r, checked, onToggle }: { r: RowView; checked: boolean; onToggle: () => void }) {
  const facts: [string, CellView, string][] = [["In", r.in, " А"], ["Ш×В×Г", r.dims, " мм"], ["Полюса", r.poles, ""], ["Icu/Icn", r.icu, " кА"], ["IP", r.ip, ""]];
  return (
    <li className={`flex gap-3 py-4 ${checked ? "bg-select" : ""}`}>
      <input type="checkbox" className="check mt-3.5" aria-label={`Выбрать ${r.sku}`} checked={checked} onChange={onToggle} />
      <Thumb slug={r.familySlug} name={r.family} />
      <div className="min-w-0 flex-1">
        <Link href={`/catalog/${r.id}`} prefetch={false} className="code text-base whitespace-normal">{r.sku}</Link>
        <p className="text-xs text-muted">{r.name}</p>
        <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          {facts.filter(([, c]) => c.kind === "value").map(([label, c, unit]) => (
            <div key={label}><dt className="text-2xs text-muted">{label}</dt><dd className="font-mono font-medium">{c.text}{unit}{c.alt && <span className="text-amber">{" "}<Icon name="differs" className="inline size-3" />{" "}<span className="sr-only">, в другом источнике </span>{c.alt}</span>}</dd></div>
          ))}
        </dl>
        {r.status !== "catalog" && <div className="mt-2"><VerifiedMark status={r.status} about={r.conflicts} /></div>}
      </div>
    </li>
  );
}

function ActiveFilters({ query, facets, onApply }: { query: CatalogQuery; facets: Props["facets"]; onApply: (q: CatalogQuery) => void }) {
  const chips: { key: string; text: string; next: CatalogQuery }[] = [
    ...(query.q ? [{ key: "q", text: `«${query.q}»`, next: { ...query, q: "" } }] : []),
    ...FACET_KEYS.flatMap((k) => query.facets[k].map((v) => ({
      key: `${k}:${v}`, text: facets[k].find((o) => o.value === v)?.label ?? v, next: { ...query, facets: { ...query.facets, [k]: query.facets[k].filter((x) => x !== v) } },
    }))),
    ...(query.inMin !== null || query.inMax !== null ? [{ key: "in", text: `In ${query.inMin !== null ? `от ${query.inMin} ` : ""}${query.inMax !== null ? `до ${query.inMax} ` : ""}А`, next: { ...query, inMin: null, inMax: null } }] : []),
    ...(query.icuMin !== null ? [{ key: "icu", text: `от ${query.icuMin} кА`, next: { ...query, icuMin: null } }] : []),
  ];
  if (!chips.length) return null;
  return (
    <ul aria-label="Заданные фильтры" className="mb-4 flex flex-wrap gap-2 print:hidden">
      {chips.map((c) => (
        <li key={c.key}>
          <button type="button" className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-ink py-1 pr-2 pl-3 text-xs font-medium text-white transition-colors hover:bg-graphite" onClick={() => onApply({ ...c.next, page: 1 })}>
            {c.text}<Icon name="close" className="size-3.5" /><span className="sr-only">, убрать</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
