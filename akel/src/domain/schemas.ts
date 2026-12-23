import { z } from "zod";

/** Откуда взято значение. Каждый параметр в карточке ссылается на такой источник. */
export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.url(),
  kind: z.enum(["pdf", "web"]),
  /** YYYY-MM; null, если редакция в документе или имени файла не указана. */
  effective_date: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
  retrieved_at: z.iso.date(),
});
export type Source = z.infer<typeof sourceSchema>;

export const attributeStatusSchema = z.enum([
  "documented", // есть в источнике, противоречий не найдено
  "conflict", // источники производителя расходятся
  "needs_passport", // в источниках нет, нужен паспорт изделия
  "not_applicable", // для этого вида изделий параметр не имеет смысла
]);
export type AttributeStatus = z.infer<typeof attributeStatusSchema>;

const scalar = z.union([z.string(), z.number()]);

export const attributeValueSchema = z
  .object({
    label: z.string().min(1),
    value: scalar.nullable(),
    unit: z.string().nullable(),
    source_id: z.string().nullable(),
    status: attributeStatusSchema,
    /** Условия, при которых значение справедливо: напряжение, стандарт, исполнение. */
    condition: z.string().nullable(),
    /** Другие значения того же параметра из других источников. */
    alternatives: z.array(z.object({ value: scalar, source_id: z.string(), where: z.string() })),
    note: z.string().nullable(),
  })
  .superRefine((a, ctx) => {
    if (a.status === "documented" && (a.value === null || !a.source_id))
      ctx.addIssue({ code: "custom", message: `«${a.label}»: documented без значения или источника` });
    if (a.status === "conflict" && a.alternatives.length === 0)
      ctx.addIssue({ code: "custom", message: `«${a.label}»: conflict без второго значения` });
    if ((a.status === "needs_passport" || a.status === "not_applicable") && a.value !== null)
      ctx.addIssue({ code: "custom", message: `«${a.label}»: значение указано при статусе ${a.status}` });
  });
export type AttributeValue = z.infer<typeof attributeValueSchema>;

export const categorySchema = z.enum([
  "mcb", "rcd", "switch", "mccb", "acb", "enclosure", "transformer", "meter", "accessory",
  "mv", "drive", "ats", "ups", "contactor", "fuse", "relay",
]);
export type Category = z.infer<typeof categorySchema>;

export const verifiedStatusSchema = z.enum([
  "verified_passport", // сверено с паспортом изделия
  "catalog", // взято из каталога производителя, паспорт не сверен
  "conflict", // источники производителя противоречат друг другу
  "needs_passport", // не хватает данных для заказа
  "MOCK_UNVERIFIED", // только тестовые фикстуры
]);
export type VerifiedStatus = z.infer<typeof verifiedStatusSchema>;

/** Что именно лежит в поле sku. Обозначение типа нельзя отправить в заказ как артикул. */
export const skuKindSchema = z.enum(["article", "order_block", "type_designation", "model"]);
export type SkuKind = z.infer<typeof skuKindSchema>;

export const enclosureSchema = z.object({
  width_mm: attributeValueSchema,
  height_mm: attributeValueSchema,
  depth_mm: attributeValueSchema,
  cable_entry: attributeValueSchema,
  plinth_height_mm: attributeValueSchema,
  wall_access: attributeValueSchema,
  mass_kg: attributeValueSchema,
  heat_dissipation_w: attributeValueSchema,
  modules: attributeValueSchema,
});
export type Enclosure = z.infer<typeof enclosureSchema>;

export const skuSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9.-]+$/),
    vendor: z.string().min(1),
    sku: z.string().min(1),
    sku_kind: skuKindSchema,
    name: z.string().min(1),
    family: z.string().min(1),
    category: categorySchema,
    rated_current_a: attributeValueSchema,
    /** Для обозначений типа: ряд номиналов, внутри которого выбирается аппарат. */
    rated_current_series_a: z.array(z.number().positive()),
    poles: attributeValueSchema,
    breaking_capacity_ka: attributeValueSchema,
    curve_or_type: attributeValueSchema,
    ip_rating: attributeValueSchema,
    mounting: attributeValueSchema,
    enclosure: enclosureSchema.nullable(),
    specs: z.array(attributeValueSchema),
    /** id документа из реестра. */
    datasheet_id: z.string().nullable(),
    datasheet_url: z.url().nullable(),
    order_notes: z.array(z.string()),
    verified_status: verifiedStatusSchema,
  })
  .superRefine((s, ctx) => {
    const all = [
      s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting,
      ...(s.enclosure ? Object.values(s.enclosure) : []), ...s.specs,
    ];
    const hasConflict = all.some((a) => a.status === "conflict");
    if (hasConflict && s.verified_status !== "conflict")
      ctx.addIssue({ code: "custom", message: `${s.sku}: есть расхождение, а статус ${s.verified_status}` });
    if ((s.category === "enclosure") !== (s.enclosure !== null))
      ctx.addIssue({ code: "custom", message: `${s.sku}: блок enclosure обязателен только для шкафов` });
  });
export type Sku = z.infer<typeof skuSchema>;

export const familySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  title: z.string().min(1),
  category: categorySchema,
  url: z.url(),
  max_current_a: z.number().positive().nullable(),
  max_breaking_ka: z.number().positive().nullable(),
  facts: z.array(attributeValueSchema),
  document_ids: z.array(z.string()),
  /** Адрес для запросов по этому направлению. */
  contact: z.email(),
});
export type ProductFamily = z.infer<typeof familySchema>;

export const crossStatusSchema = z.enum(["exact", "functional", "derated", "unverified"]);
export type CrossStatus = z.infer<typeof crossStatusSchema>;

export const crossReferenceSchema = z
  .object({
    id: z.string().min(1),
    from_vendor: z.string().nullable(),
    from_codes: z.array(z.string().min(1)).min(1),
    to_code: z.string().min(1),
    to_family: z.string().min(1),
    status: crossStatusSchema,
    /** Обязательные расхождения и условия замены. */
    deviations: z.array(z.string().min(1)),
    source_id: z.string().nullable(),
  })
  .superRefine((c, ctx) => {
    if (c.status !== "unverified" && !c.source_id)
      ctx.addIssue({ code: "custom", message: `${c.id}: статус ${c.status} без источника` });
    if (c.status !== "exact" && c.deviations.length === 0)
      ctx.addIssue({ code: "custom", message: `${c.id}: не exact, но расхождения не указаны` });
  });
export type CrossReference = z.infer<typeof crossReferenceSchema>;

export const documentTypeSchema = z.enum([
  "catalog", "manual", "certificate", "questionnaire", "schematics", "dwg", "step",
]);
export type DocumentType = z.infer<typeof documentTypeSchema>;

export const documentRevisionSchema = z.object({
  /** Обозначение редакции, как у производителя: «12.2026». */
  rev: z.string().nullable(),
  effective_date: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
  valid_until: z.iso.date().nullable(),
  file_name: z.string().min(1),
  file_format: z.enum(["PDF", "JPG", "STEP", "DXF", "DWG"]),
  url: z.url(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/).nullable(),
  /** Страница сайта, с которой ведёт ссылка на эту редакцию. */
  linked_from: z.string().min(1),
  note: z.string().nullable(),
});
export type DocumentRevision = z.infer<typeof documentRevisionSchema>;

export const engineeringDocumentSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  type: documentTypeSchema,
  families: z.array(z.string()),
  standard_ref: z.array(z.string()),
  /** От новой редакции к старой. */
  revisions: z.array(documentRevisionSchema).min(1),
});
export type EngineeringDocument = z.infer<typeof engineeringDocumentSchema>;

/* ---------- Спецификация / RFQ ---------- */

export const specGroupSchema = z.enum(["main", "spares_commissioning", "spares_2y", "options"]);
export type SpecGroup = z.infer<typeof specGroupSchema>;

export const coverageSchema = z.enum(["matched", "needs_analog", "needs_deviation"]);
export type Coverage = z.infer<typeof coverageSchema>;

export const skuBriefSchema = z.object({
  id: z.string(),
  sku: z.string(),
  sku_kind: skuKindSchema,
  name: z.string(),
  family: z.string(),
  category: categorySchema,
  contact: z.string(),
  verified_status: verifiedStatusSchema,
  datasheet_id: z.string().nullable(),
  datasheet_rev: z.string().nullable(),
  datasheet_date: z.string().nullable(),
});
export type SkuBrief = z.infer<typeof skuBriefSchema>;

export const specLineSchema = z.object({
  id: z.string().min(1),
  group: specGroupSchema,
  /** Код так, как он записан в проекте. */
  requested: z.string().trim().max(200),
  name: z.string().trim().max(500),
  qty: z.number().positive().max(1_000_000),
  unit: z.string().trim().min(1).max(20),
  match: skuBriefSchema.nullable(),
  /** Часть заказного кода после найденного блока: исполнение, привод, расцепитель. */
  tail: z.string().nullable(),
  coverage: coverageSchema,
  /** YYYY-MM редакции каталога, заложенной в проект. */
  project_rev: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
  deviation: z.string().max(2000),
  note: z.string().max(1000),
});
export type SpecLine = z.infer<typeof specLineSchema>;

export const rfqHeaderSchema = z.object({
  company: z.string().max(200),
  inn: z.string().max(12),
  person: z.string().max(200),
  email: z.string().max(200),
  phone: z.string().max(50),
  project: z.string().max(300),
  project_code: z.string().max(100),
  delivery: z.string().max(300),
  deadline: z.string().max(10),
  comment: z.string().max(3000),
});
export type RfqHeader = z.infer<typeof rfqHeaderSchema>;

export const rfqDraftSchema = z.object({
  version: z.literal(1),
  header: rfqHeaderSchema,
  lines: z.array(specLineSchema).max(2000),
});
export type RfqDraft = z.infer<typeof rfqDraftSchema>;
