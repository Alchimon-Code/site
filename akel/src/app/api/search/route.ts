import type { NextRequest } from "next/server";
import { toBrief } from "@/data";
import { findCross, searchSkus } from "@/lib/match";

const LIMIT = 8;

export function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  const found = searchSkus(q);
  return Response.json({ items: found.slice(0, LIMIT).map(toBrief), total: found.length, cross: findCross(q) ?? null });
}
