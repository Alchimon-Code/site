/** Параметры каталога в URL. Файл не тянет базу позиций, поэтому годится для клиентских компонентов. */

/** Фасеты с множественным выбором. Ключ совпадает с параметром URL. */
export const FACET_KEYS = ["cat", "family", "poles", "curve", "ip", "status"] as const;
export type FacetKey = (typeof FACET_KEYS)[number];

export const FACET_LABEL: Record<FacetKey, string> = {
  cat: "Группа", family: "Серия", poles: "Полюса", curve: "Характеристика", ip: "Степень защиты", status: "Статус данных",
};

export const SORT_KEYS = ["sku", "in", "icu"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export type CatalogQuery = {
  q: string;
  facets: Record<FacetKey, string[]>;
  inMin: number | null;
  inMax: number | null;
  icuMin: number | null;
  sort: SortKey | null;
  desc: boolean;
  page: number;
};

export function toParams(q: CatalogQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  for (const k of FACET_KEYS) for (const v of q.facets[k]) p.append(k, v);
  if (q.inMin !== null) p.set("in_min", String(q.inMin));
  if (q.inMax !== null) p.set("in_max", String(q.inMax));
  if (q.icuMin !== null) p.set("icu_min", String(q.icuMin));
  if (q.sort) p.set("sort", q.sort);
  if (q.sort && q.desc) p.set("dir", "desc");
  if (q.page > 1) p.set("page", String(q.page));
  return p;
}

export const catalogHref = (q: CatalogQuery, patch: Partial<CatalogQuery> = {}): string => {
  const s = toParams({ ...q, page: 1, ...patch }).toString();
  return s ? `/catalog?${s}` : "/catalog";
};

export type FacetOption = { value: string; label: string; count: number; selected: boolean };
