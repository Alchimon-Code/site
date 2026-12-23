import { getFamily, skus } from "@/data";
import { CATEGORY_LABEL, VERIFIED_LABEL } from "@/domain/labels";
import { categorySchema, verifiedStatusSchema, type AttributeValue, type Sku } from "@/domain/schemas";
import { FACET_KEYS, SORT_KEYS, type CatalogQuery, type FacetKey, type FacetOption } from "./catalog-params";
import { searchSkus } from "./match";

export const PAGE_SIZE = 100;

export type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] : v) ?? "";
const list = (v: string | string[] | undefined): string[] => [...new Set((Array.isArray(v) ? v : v ? [v] : []).filter(Boolean))];

/** Мусор в URL не роняет страницу: непонятный параметр считается незаданным. */
const number = (v: string | string[] | undefined): number | null => {
  const s = first(v).trim().replace(",", ".");
  const n = Number(s);
  return s && Number.isFinite(n) && n >= 0 ? n : null;
};

export function parseQuery(p: RawParams): CatalogQuery {
  const sort = first(p.sort);
  return {
    q: first(p.q).trim().slice(0, 200),
    facets: {
      cat: list(p.cat).filter((c) => categorySchema.safeParse(c).success),
      family: list(p.family),
      poles: list(p.poles),
      curve: list(p.curve),
      ip: list(p.ip),
      status: list(p.status).filter((s) => verifiedStatusSchema.safeParse(s).success),
    },
    inMin: number(p.in_min),
    inMax: number(p.in_max),
    icuMin: number(p.icu_min),
    sort: SORT_KEYS.find((k) => k === sort) ?? null,
    desc: first(p.dir) === "desc",
    page: Math.max(1, Math.floor(number(p.page) ?? 1)),
  };
}

const tokens = (a: AttributeValue): string[] => (typeof a.value === "string" ? a.value.split(", ") : []);

const facetValues: Record<FacetKey, (s: Sku) => string[]> = {
  cat: (s) => [s.category],
  family: (s) => [s.family],
  poles: (s) => tokens(s.poles),
  curve: (s) => tokens(s.curve_or_type),
  // Для расхождения показываем оба значения: иначе позиция исчезнет из одного из фильтров.
  ip: (s) => [...tokens(s.ip_rating), ...s.ip_rating.alternatives.map((x) => String(x.value))],
  status: (s) => [s.verified_status],
};

const currents = (s: Sku): number[] =>
  s.rated_current_series_a.length ? s.rated_current_series_a : typeof s.rated_current_a.value === "number" ? [s.rated_current_a.value] : [];

/** Наименьшее из заявленных значений: при расхождении источников подбор идёт по худшему. */
export const icuFloor = (s: Sku): number | null => {
  const all = [s.breaking_capacity_ka.value, ...s.breaking_capacity_ka.alternatives.map((a) => a.value)].filter((v) => typeof v === "number");
  return all.length ? Math.min(...all) : null;
};

function passes(s: Sku, q: CatalogQuery, except?: FacetKey): boolean {
  for (const k of FACET_KEYS) {
    const want = q.facets[k];
    if (k !== except && want.length && !facetValues[k](s).some((v) => want.includes(v))) return false;
  }
  if (q.inMin !== null || q.inMax !== null) {
    const lo = q.inMin ?? 0;
    const hi = q.inMax ?? Infinity;
    if (!currents(s).some((a) => a >= lo && a <= hi)) return false;
  }
  if (q.icuMin !== null) {
    const icu = icuFloor(s);
    if (icu === null || icu < q.icuMin) return false;
  }
  return true;
}

const optionLabel = (k: FacetKey, v: string): string => {
  if (k === "cat") return CATEGORY_LABEL[categorySchema.parse(v)];
  if (k === "status") return VERIFIED_LABEL[verifiedStatusSchema.parse(v)];
  if (k === "family") return getFamily(v).name;
  return v;
};

/** Число у значения — сколько позиций останется, если выбрать его при остальных фильтрах. */
function facetOptions(base: Sku[], q: CatalogQuery, k: FacetKey): FacetOption[] {
  const counts = new Map<string, number>();
  for (const s of skus) for (const v of facetValues[k](s)) if (!counts.has(v)) counts.set(v, 0);
  for (const s of base) if (passes(s, q, k)) for (const v of facetValues[k](s)) counts.set(v, counts.get(v)! + 1);
  const options = [...counts].map(([value, count]) => ({ value, count, label: optionLabel(k, value), selected: q.facets[k].includes(value) }));
  return k === "poles" || k === "ip" ? options.sort((a, b) => a.label.localeCompare(b.label, "ru", { numeric: true })) : options;
}

export function runQuery(q: CatalogQuery) {
  const base = q.q ? searchSkus(q.q) : skus;
  const rows = base.filter((s) => passes(s, q));
  if (q.sort) {
    const dir = q.desc ? -1 : 1;
    const key = (s: Sku): number | null => (q.sort === "in" ? (typeof s.rated_current_a.value === "number" ? s.rated_current_a.value : null) : icuFloor(s));
    rows.sort((a, b) => {
      if (q.sort === "sku") return dir * a.sku.localeCompare(b.sku, "ru", { numeric: true });
      const [x, y] = [key(a), key(b)];
      // Позиции без значения всегда внизу, в каком бы порядке ни шла сортировка.
      return x === null ? (y === null ? 0 : 1) : y === null ? -1 : dir * (x - y);
    });
  }
  const facets = Object.fromEntries(FACET_KEYS.map((k) => [k, facetOptions(base, q, k)])) as Record<FacetKey, FacetOption[]>;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(q.page, pages);
  return { rows, facets, page, pages, pageRows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}
