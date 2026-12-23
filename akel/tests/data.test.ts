import { describe, expect, it } from "vitest";
import { crossReferences, documents, families, getFamily, getSku, skus, sources } from "@/data";
import { FAMILIES } from "@/data/families";
import { attributeValueSchema, skuSchema, type AttributeValue, type Sku } from "@/domain/schemas";
import { normalizeCode } from "@/domain/normalize";

const attrs = (s: Sku): AttributeValue[] => [
  s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting,
  ...(s.enclosure ? Object.values(s.enclosure) : []), ...s.specs,
];
const bySku = (code: string) => {
  const s = skus.find((x) => x.sku === code);
  if (!s) throw new Error(`нет ${code}`);
  return s;
};

describe("целостность базы", () => {
  it("id и нормализованные коды уникальны", () => {
    expect(new Set(skus.map((s) => s.id)).size).toBe(skus.length);
    expect(new Set(skus.map((s) => normalizeCode(s.sku))).size).toBe(skus.length);
    expect(new Set(documents.map((d) => d.id)).size).toBe(documents.length);
    expect(new Set(families.map((f) => f.slug)).size).toBe(families.length);
  });

  it("каждый source_id ведёт на существующий источник", () => {
    const all = [...skus.flatMap(attrs), ...FAMILIES.flatMap((f) => f.facts)];
    const used = all.flatMap((a) => [a.source_id, ...a.alternatives.map((x) => x.source_id)]).filter((x) => x !== null);
    const missing = [...new Set([...used, ...crossReferences.flatMap((c) => c.source_id ?? [])])].filter((id) => !sources.has(id));
    expect(missing).toEqual([]);
  });

  it("семейства и каталоги, на которые ссылаются позиции, существуют", () => {
    for (const s of skus) {
      expect(() => getFamily(s.family)).not.toThrow();
      if (s.datasheet_id) expect(s.datasheet_url, s.sku).not.toBeNull();
    }
    const slugs = new Set(families.map((f) => f.slug));
    expect(documents.flatMap((d) => d.families).filter((f) => !slugs.has(f))).toEqual([]);
  });

  it("в рабочих данных нет тестовых записей и ничто не выдано за сверенное с паспортом", () => {
    expect(skus.filter((s) => s.verified_status === "MOCK_UNVERIFIED" || s.verified_status === "verified_passport")).toEqual([]);
  });

  it("ссылки ведут только на сайт производителя", () => {
    for (const d of documents) for (const r of d.revisions) expect(new URL(r.url).origin).toBe("https://ak-el.ru");
  });
});

describe("контрольные точки каталога", () => {
  const cases: [string, number, string, string][] = [
    ["300053", 1, "1P", "C"], ["300065", 63, "1P", "C"], ["300104", 63, "4P", "C"],
    ["300001L", 1, "1P", "B"], ["300117L", 63, "1P", "D"], ["300156L", 63, "4P", "D"],
    ["400469", 80, "1P", "C"], ["400483", 125, "4P", "C"], ["400498", 125, "4P", "D"],
  ];
  it.each(cases)("%s: %i А, %s, %s", (code, a, poles, curve) => {
    const s = bySku(code);
    expect([s.rated_current_a.value, s.poles.value, s.curve_or_type.value]).toEqual([a, poles, curve]);
  });

  it("дифзащита и шкафы", () => {
    expect(bySku("400800").family).toBe("arp");
    expect(bySku("400853").family).toBe("arp");
    expect(bySku("400629").family).toBe("vdn");
    expect(bySku("644558").enclosure?.width_mm.value).toBe(1300);
    expect(skus.some((s) => s.sku === "KK1210KN")).toBe(false); // такого каркаса в каталоге KUB нет
  });

  it("спорная Icu ВАВ-С 4000 А показана меньшей, второе значение не потеряно", () => {
    const icu = bySku("BAB-C40-100").breaking_capacity_ka;
    expect([icu.status, icu.value, icu.alternatives[0]?.value]).toEqual(["conflict", 85, 100]);
  });
});

describe("схемы не пропускают недостоверные записи", () => {
  const sample = getSku("300053")!;
  it("значение без источника", () => {
    expect(attributeValueSchema.safeParse({ ...sample.rated_current_a, source_id: null }).success).toBe(false);
  });
  it("расхождение, скрытое за статусом «по каталогу»", () => {
    expect(skuSchema.safeParse({ ...bySku("BAB-C40-100"), verified_status: "catalog" }).success).toBe(false);
  });
  it("фикстура с MOCK_UNVERIFIED допустима только как тестовая", () => {
    expect(skuSchema.safeParse({ ...sample, sku: "MOCK-1", verified_status: "MOCK_UNVERIFIED" }).success).toBe(true);
  });
  it("неподтверждённая замена не может называться точной", () => {
    expect(crossReferences.filter((c) => c.status === "exact")).toEqual([]);
  });
});
