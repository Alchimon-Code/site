import type { DocumentRevision, DocumentType, EngineeringDocument } from "@/domain/schemas";

/** Порядок разделов архива. Разделы без файлов тоже показываются: пробел в комплекте должен быть виден. */
export const DOC_TYPES: DocumentType[] = ["catalog", "manual", "certificate", "questionnaire", "schematics", "dwg", "step"];

export const revisionKey = (doc: Pick<EngineeringDocument, "id">, rev: Pick<DocumentRevision, "rev">): string => `${doc.id}@${rev.rev ?? ""}`;
