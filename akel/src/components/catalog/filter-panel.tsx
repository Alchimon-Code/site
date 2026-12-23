"use client";

import { useState, type FormEvent } from "react";
import { FACET_KEYS, FACET_LABEL, toParams, type CatalogQuery, type FacetKey, type FacetOption } from "@/lib/catalog-params";

type Texts = { q: string; inMin: string; inMax: string; icuMin: string };
const texts = (q: CatalogQuery): Texts => ({ q: q.q, inMin: q.inMin?.toString() ?? "", inMax: q.inMax?.toString() ?? "", icuMin: q.icuMin?.toString() ?? "" });
const toNumber = (s: string): number | null => {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() && Number.isFinite(n) && n >= 0 ? n : null;
};

type Props = { query: CatalogQuery; facets: Record<FacetKey, FacetOption[]>; onApply: (q: CatalogQuery) => void };

export function FilterPanel({ query, facets, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => texts(query));
  // Текст полей следует за URL: кнопка «Назад» и сброс должны менять и их.
  const [seen, setSeen] = useState(() => JSON.stringify(texts(query)));
  const now = JSON.stringify(texts(query));
  if (now !== seen) { setSeen(now); setDraft(texts(query)); }

  const withTexts = (): CatalogQuery => ({ ...query, q: draft.q.trim(), inMin: toNumber(draft.inMin), inMax: toNumber(draft.inMax), icuMin: toNumber(draft.icuMin), page: 1 });
  const toggle = (k: FacetKey, v: string) => {
    const next = withTexts();
    const old = next.facets[k];
    onApply({ ...next, facets: { ...next.facets, [k]: old.includes(v) ? old.filter((x) => x !== v) : [...old, v] } });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); onApply(withTexts()); };
  const active = toParams({ ...query, sort: null, page: 1 }).size;
  const reset = () => onApply({ ...query, q: "", facets: { cat: [], family: [], poles: [], curve: [], ip: [], status: [] }, inMin: null, inMax: null, icuMin: null, page: 1 });
  const bind = (k: keyof Texts) => ({ value: draft[k], onChange: (e: { target: HTMLInputElement }) => setDraft((d) => ({ ...d, [k]: e.target.value })) });

  return (
    <form action="/catalog" onSubmit={submit} aria-label="Фильтры" className="print:hidden">
      <button type="button" className="btn w-full lg:hidden" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
        {open ? "Скрыть фильтры" : `Фильтры${active ? `, задано: ${active}` : ""}`}
      </button>
      <div id="filters" className={`${open ? "mt-3" : "hidden"} lg:relative lg:mt-0 lg:block lg:max-h-[78dvh] lg:overflow-y-auto lg:pr-2`}>
        <label className="label" htmlFor="f-q">Код или наименование</label>
        <input id="f-q" name="q" className="field font-mono" {...bind("q")} />
        <fieldset className="mt-3">
          <legend className="label">Номинальный ток, А</legend>
          <div className="flex items-center gap-1.5">
            <input name="in_min" inputMode="decimal" aria-label="Ток от, А" placeholder="от" className="field font-mono" {...bind("inMin")} />
            <span aria-hidden>–</span>
            <input name="in_max" inputMode="decimal" aria-label="Ток до, А" placeholder="до" className="field font-mono" {...bind("inMax")} />
          </div>
        </fieldset>
        <label className="label mt-3" htmlFor="f-icu">Отключающая способность от, кА</label>
        <input id="f-icu" name="icu_min" inputMode="decimal" className="field font-mono" {...bind("icuMin")} />
        <p className="mt-1 text-2xs text-muted">Напряжение и стандарт испытаний у серий разные, они указаны в строке. При расхождении источников берётся меньшее значение.</p>
        <div className="mt-2 flex gap-3">
          <button type="submit" className="btn">Применить</button>
          {active > 0 && <button type="button" className="btn-text" onClick={reset}>Сбросить всё</button>}
        </div>
        {FACET_KEYS.map((k) => <Facet key={k} k={k} options={facets[k]} chosen={query.facets[k]} onToggle={toggle} />)}
      </div>
    </form>
  );
}

const COLLAPSED = 8;

function Facet({ k, options, chosen, onToggle }: { k: FacetKey; options: FacetOption[]; chosen: string[]; onToggle: (k: FacetKey, v: string) => void }) {
  const [all, setAll] = useState(false);
  // Пустые значения не занимают место, но выбранное остаётся видимым, чтобы его можно было снять.
  const useful = options.filter((o) => o.count > 0 || chosen.includes(o.value));
  const list = all ? useful : useful.filter((o, i) => i < COLLAPSED || chosen.includes(o.value));
  if (!useful.length) return null;
  return (
    <fieldset className="mt-4 border-t border-line pt-2">
      <legend className="float-left mb-1 w-full font-cond text-sm font-semibold">{FACET_LABEL[k]}</legend>
      <ul className="clear-both">
        {list.map((o) => (
          <li key={o.value}>
            <label className="flex min-h-7 items-start gap-2 py-1 text-xs hover:bg-panel">
              <input type="checkbox" name={k} value={o.value} className="check" checked={chosen.includes(o.value)} onChange={() => onToggle(k, o.value)} />
              <span className="flex-1">{o.label}</span>
              <span className="font-mono text-muted"><span className="sr-only">позиций: </span>{o.count}</span>
            </label>
          </li>
        ))}
      </ul>
      {useful.length > COLLAPSED && <button type="button" className="btn-text text-xs" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Свернуть" : `Ещё ${useful.length - COLLAPSED}`}</button>}
    </fieldset>
  );
}
