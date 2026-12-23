import { createHash } from "node:crypto";
import { strToU8, zipSync, type Zippable } from "fflate";
import { documents } from "@/data";
import { RETRIEVED_AT } from "@/data/documents";
import type { DocumentRevision, EngineeringDocument } from "@/domain/schemas";
import { toCsv } from "./csv";
import { revisionKey } from "./docs";

const FILE_LIMIT = 60 * 1024 * 1024;
const TOTAL_LIMIT = 200 * 1024 * 1024;
const TIMEOUT_MS = 60_000;

type Item = { doc: EngineeringDocument; rev: DocumentRevision };

export type ManifestEntry = {
  document_id: string; title: string; type: string; rev: string | null; effective_date: string | null; valid_until: string | null;
  file_format: string; standard_ref: string[]; url: string; path: string | null; bytes: number | null; sha256: string | null; problem: string | null;
};

/** Скачиваются только файлы из реестра: произвольный адрес через параметр передать нельзя. */
export function resolveItems(keys: string[]): Item[] {
  const all = new Map(documents.flatMap((doc) => doc.revisions.map((rev) => [revisionKey(doc, rev), { doc, rev }] as const)));
  return [...new Set(keys)].flatMap((k) => all.get(k) ?? []);
}

const entry = ({ doc, rev }: Item): ManifestEntry => ({
  document_id: doc.id, title: doc.title, type: doc.type, rev: rev.rev, effective_date: rev.effective_date, valid_until: rev.valid_until,
  file_format: rev.file_format, standard_ref: doc.standard_ref, url: rev.url, path: null, bytes: null, sha256: rev.sha256, problem: null,
});

export function manifestCsv(entries: ManifestEntry[]): string {
  return toCsv([
    ["Документ", "Редакция", "Дата редакции", "Действует до", "Формат", "Стандарты", "Файл в архиве", "Размер, байт", "SHA-256", "Адрес", "Замечание"],
    ...entries.map((e) => [e.title, e.rev, e.effective_date, e.valid_until, e.file_format, e.standard_ref.join(", "), e.path, e.bytes, e.sha256, e.url, e.problem]),
  ]);
}

export const plainManifest = (items: Item[]): string => manifestCsv(items.map(entry));

/** Читает тело с ограничением: Content-Length может отсутствовать или врать. */
async function readLimited(res: Response, limit: number): Promise<Uint8Array | null> {
  if (Number(res.headers.get("content-length")) > limit) { await res.body?.cancel(); return null; }
  if (!res.body) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    size += value.length;
    if (size > limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
}

export type ArchiveResult = { zip: Uint8Array<ArrayBuffer> | null; entries: ManifestEntry[] };

/** Недоступный файл не срывает архив: он попадает в манифест с причиной. zip = null, если не скачался ни один. */
export async function buildArchive(items: Item[], fetchImpl: typeof fetch = fetch): Promise<ArchiveResult> {
  const files: Zippable = {};
  const entries: ManifestEntry[] = [];
  let total = 0;
  for (const item of items) {
    const e = entry(item);
    entries.push(e);
    try {
      const res = await fetchImpl(item.rev.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) { e.problem = `Сервер производителя ответил ${res.status}`; await res.body?.cancel(); continue; }
      // Страница «не найдено» с кодом 200 не должна попасть в архив под видом паспорта.
      if (res.headers.get("content-type")?.includes("text/html")) { e.problem = "Вместо файла пришла веб-страница"; await res.body?.cancel(); continue; }
      const data = await readLimited(res, Math.min(FILE_LIMIT, TOTAL_LIMIT - total));
      if (!data) { e.problem = "Файл больше допустимого для архива, скачайте его по адресу"; continue; }
      total += data.length;
      e.bytes = data.length;
      e.sha256 = createHash("sha256").update(data).digest("hex");
      e.path = `${item.doc.type}/${item.doc.id}/${item.rev.file_name}`;
      files[e.path] = [data, { level: 0 }]; // PDF и JPG уже сжаты
    } catch {
      e.problem = "Файл не удалось скачать с сервера производителя";
    }
  }
  if (!Object.keys(files).length) return { zip: null, entries };
  files["manifest.json"] = strToU8(JSON.stringify({ generated_at: new Date().toISOString(), registry_checked_at: RETRIEVED_AT, files: entries }, null, 2));
  files["manifest.csv"] = strToU8(manifestCsv(entries));
  return { zip: zipSync(files), entries };
}
