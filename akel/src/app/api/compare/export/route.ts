import type { NextRequest } from "next/server";
import { getSku } from "@/data";
import { compareSkus } from "@/lib/compare";
import { COMPARE_MAX } from "@/lib/limits";
import { compareRows } from "@/lib/table-export";
import { tableResponse } from "@/lib/table-response";

export function GET(req: NextRequest) {
  const ids = [...new Set(req.nextUrl.searchParams.getAll("id"))].slice(0, COMPARE_MAX);
  const items = ids.flatMap((id) => getSku(id) ?? []);
  if (items.length < 2) return Response.json({ error: "Для сравнения нужны хотя бы две позиции." }, { status: 400 });
  return tableResponse(compareRows(items, compareSkus(items)), req.nextUrl.searchParams.get("format"), "akel-compare", [38, ...items.map(() => 36), 26]);
}
