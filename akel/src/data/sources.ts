import type { Source } from "@/domain/schemas";
import { DOCUMENTS, RETRIEVED_AT } from "./documents";

const web = (id: string, title: string, path: string): Source => ({
  id: `web:${id}`, title, url: `https://ak-el.ru${path}`, kind: "web", effective_date: null, retrieved_at: RETRIEVED_AT,
});

const PAGES: Source[] = [
  web("katalog", "Продукция АКЭЛ", "/katalog/"),
  web("contacts", "Контакты АКЭЛ", "/contacts/"),
  web("vav-c", "ВАВ-C, страница серии", "/katalog/vav_c.php"),
  web("vav-p-2000", "ВАВ-Р 2000AF, страница серии", "/katalog/vav-p/2000-af/"),
  web("vav-p-4000", "ВАВ-Р 4000AF, страница серии", "/katalog/vav-p/4000-af/"),
  web("vav-p", "ВАВ-Р, страница серии", "/katalog/vav-p/"),
  web("va57", "ВА57, страница серии", "/katalog/va_57.php"),
  web("va55", "ВА55, страница серии", "/katalog/va_55_.php"),
  web("va55-pro", "ВА55-PRO, страница серии", "/katalog/va_55_pro/va-55-pro/"),
  web("va55-pro-1600", "ВА55-PRO 1600AF", "/katalog/va_55_pro/va-55-pro/1600af/"),
  web("va57-aksol", "ВА57-AKSOL НР, страница серии", "/katalog/va57-aksol/"),
  web("vn-is-aksol", "ВН-IS-AKSOL, страница серии", "/katalog/bh-is-aksol/"),
  web("va47", "ВА47, страница раздела", "/katalog/va_47.php"),
  web("akset", "AkSet, страница серии", "/katalog/akset/"),
  web("ls-1000-tsl", "AKELCAST LS 1000 кВА (ТСЛ)", "/katalog/dry_transformers/ls/1000/tsl/"),
  web("ls-1000-tszl", "AKELCAST LS 1000 кВА (ТСЗЛ)", "/katalog/dry_transformers/ls/1000/tszl/"),
  web("ls-1600-tsl", "AKELCAST LS 1600 кВА (ТСЛ)", "/katalog/dry_transformers/ls/1600/tsl/"),
  web("ls-2000-tsl", "AKELCAST LS 2000 кВА (ТСЛ)", "/katalog/dry_transformers/ls/2000/tsl/"),
  web("transformers", "AKELCAST, страница раздела", "/katalog/dry_transformers.php"),
  web("mac", "MAC-AKEL, страница серии", "/katalog/mac-akel/"),
  web("av2m", "АВ(2)М, страница серии", "/katalog/av2m/"),
  web("ups", "Однофазные ИБП", "/katalog/power-supply/"),
];

/** Каждая редакция документа тоже источник: «cat-vav-c@12.2026». */
const FROM_DOCS: Source[] = DOCUMENTS.flatMap((d) =>
  d.revisions.map((r) => ({
    id: `${d.id}@${r.rev ?? "б-р"}`,
    title: `${d.title}${r.rev ? `, ред. ${r.rev}` : ", редакция не указана"}`,
    url: r.url,
    kind: "pdf" as const,
    effective_date: r.effective_date,
    retrieved_at: RETRIEVED_AT,
  })),
);

export const SOURCES: ReadonlyMap<string, Source> = new Map([...PAGES, ...FROM_DOCS].map((s) => [s.id, s]));
