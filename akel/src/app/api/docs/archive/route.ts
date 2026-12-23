import type { NextRequest } from "next/server";
import { buildArchive, plainManifest, resolveItems } from "@/lib/archive";
import { ARCHIVE_MAX_DOCS } from "@/lib/limits";

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const items = resolveItems(req.nextUrl.searchParams.getAll("doc"));
  if (!items.length) return Response.json({ error: "Не выбран ни один документ из реестра." }, { status: 400 });
  if (items.length > ARCHIVE_MAX_DOCS) return Response.json({ error: `В один архив входит не больше ${ARCHIVE_MAX_DOCS} документов.` }, { status: 400 });

  if (req.nextUrl.searchParams.get("format") === "manifest")
    return new Response(plainManifest(items), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="akel-manifest.csv"' } });

  const { zip, entries } = await buildArchive(items);
  if (!zip) return Response.json({ error: "Сервер производителя не отдал ни одного файла. Скачайте манифест со ссылками или повторите позже." }, { status: 502 });
  return new Response(zip, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": 'attachment; filename="akel-docs.zip"',
      "x-archive-missing": String(entries.filter((e) => e.problem).length),
    },
  });
}
