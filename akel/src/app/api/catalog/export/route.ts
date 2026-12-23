import type { NextRequest } from "next/server";
import { getFamily } from "@/data";
import { parseQuery, runQuery, type RawParams } from "@/lib/catalog-query";
import { catalogRows } from "@/lib/table-export";
import { tableResponse } from "@/lib/table-response";

/** Выгружает весь результат фильтра, а не текущую страницу. */
export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const raw: RawParams = Object.fromEntries([...new Set(params.keys())].map((k) => [k, params.getAll(k)]));
  const { rows } = runQuery(parseQuery(raw));
  return tableResponse(
    catalogRows(rows, (f) => getFamily(f).name, (s) => s.datasheet_url ?? getFamily(s.family).url),
    params.get("format"), "akel-catalog", [22, 18, 44, 16, 9, 10, 26, 28, 24, 24, 24, 30, 60],
  );
}
