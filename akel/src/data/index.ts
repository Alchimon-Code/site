import { z } from "zod";
import {
  crossReferenceSchema, engineeringDocumentSchema, familySchema, skuSchema,
  type EngineeringDocument, type ProductFamily, type Sku, type SkuBrief,
} from "@/domain/schemas";
import { CROSS_REFERENCES } from "./crossrefs";
import { DOCUMENTS } from "./documents";
import { FAMILIES } from "./families";
import { ENCLOSURES, ENCLOSURE_ACCESSORIES } from "./skus/enclosures";
import { MODULAR } from "./skus/modular";
import { OTHER } from "./skus/other";
import { POWER } from "./skus/power";
import { SOURCES } from "./sources";

/** Данные проверяются при загрузке модуля: сборка с некорректной записью не пройдёт. */
export const skus = z.array(skuSchema).parse([...POWER, ...MODULAR, ...ENCLOSURES, ...ENCLOSURE_ACCESSORIES, ...OTHER]);
export const documents = z.array(engineeringDocumentSchema).parse(DOCUMENTS);
export const families = z.array(familySchema).parse(FAMILIES);
export const crossReferences = z.array(crossReferenceSchema).parse(CROSS_REFERENCES);
export const sources = SOURCES;

const skuById = new Map(skus.map((s) => [s.id, s]));
const familyBySlug = new Map(families.map((f) => [f.slug, f]));
const documentById = new Map(documents.map((d) => [d.id, d]));

export const getSku = (id: string): Sku | undefined => skuById.get(id);
export const getDocument = (id: string): EngineeringDocument | undefined => documentById.get(id);

export function getFamily(slug: string): ProductFamily {
  const f = familyBySlug.get(slug);
  if (!f) throw new Error(`Семейство ${slug} не описано в data/families.ts`);
  return f;
}

export function toBrief(s: Sku): SkuBrief {
  const rev = s.datasheet_id ? getDocument(s.datasheet_id)?.revisions[0] : undefined;
  return {
    id: s.id, sku: s.sku, sku_kind: s.sku_kind, name: s.name, family: s.family, category: s.category,
    contact: getFamily(s.family).contact, verified_status: s.verified_status,
    datasheet_id: s.datasheet_id, datasheet_rev: rev?.rev ?? null, datasheet_date: rev?.effective_date ?? null,
  };
}
