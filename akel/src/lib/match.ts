import { crossReferences, skus, toBrief } from "@/data";
import { normalizeCode, normalizeWords, tailAfter } from "@/domain/normalize";
import type { CrossReference, Sku, SkuBrief } from "@/domain/schemas";

export type MatchResult =
  | { kind: "exact"; brief: SkuBrief; tail: null }
  | { kind: "block"; brief: SkuBrief; tail: string } // найден блок или тип, остаток кода не проверен
  | { kind: "cross"; cross: CrossReference }
  | { kind: "none"; suggestions: SkuBrief[] };

const byCode = new Map(skus.map((s) => [normalizeCode(s.sku), s]));

/** Префикс ищем только у кодов, которые по своей природе неполные. Артикул сравнивается целиком. */
const prefixes = [...byCode].filter(([, s]) => s.sku_kind === "order_block" || s.sku_kind === "type_designation")
  .sort((a, b) => b[0].length - a[0].length);

const crossCodes = crossReferences.flatMap((c) => c.from_codes.map((code) => ({ key: normalizeCode(code), cross: c })))
  .sort((a, b) => b.key.length - a.key.length);

/** «50» — начало «500», но это другой номинал. */
const continues = (code: string, prefix: string) =>
  code.startsWith(prefix) && !(/\d$/.test(prefix) && /^\d/.test(code.slice(prefix.length)));

export function findCross(input: string): CrossReference | undefined {
  const code = normalizeCode(input);
  return crossCodes.find((c) => continues(code, c.key))?.cross;
}

export function matchCode(input: string): MatchResult {
  const code = normalizeCode(input);
  if (!code) return { kind: "none", suggestions: [] };
  const exact = byCode.get(code);
  if (exact) return { kind: "exact", brief: toBrief(exact), tail: null };

  const block = prefixes.find(([p]) => continues(code, p));
  if (block) return { kind: "block", brief: toBrief(block[1]), tail: tailAfter(input, block[0]) };

  const cross = findCross(input);
  if (cross) return { kind: "cross", cross };

  // «644501 TG206W Шкаф настенный»: артикул записан вместе с наименованием.
  for (const word of input.split(/[\s,;]+/)) {
    const s = byCode.get(normalizeCode(word));
    if (s?.sku_kind === "article") return { kind: "exact", brief: toBrief(s), tail: null };
  }
  return { kind: "none", suggestions: searchSkus(input, 3).map(toBrief) };
}

const haystack = skus.map((s) => ({ s, code: normalizeCode(s.sku), text: normalizeWords(`${s.sku} ${s.name}`).join(" ") }));

const score = (h: (typeof haystack)[number], code: string, words: string[]): number => {
  if (h.code === code) return 4;
  if (h.code.startsWith(code)) return 3;
  if (code.length >= 3 && h.code.includes(code)) return 2;
  return words.every((w) => h.text.includes(w)) ? 1 : 0;
};

/** Поиск по коду и наименованию. Порядок: точное совпадение, начало кода, часть кода, слова. */
export function searchSkus(query: string, limit = Infinity): Sku[] {
  const code = normalizeCode(query);
  if (!code) return [];
  const words = normalizeWords(query);
  return haystack
    .map((h) => ({ s: h.s, k: score(h, code, words) }))
    .filter((x) => x.k > 0)
    .sort((a, b) => b.k - a.k)
    .slice(0, limit)
    .map((x) => x.s);
}
