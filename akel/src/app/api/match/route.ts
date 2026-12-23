import { z } from "zod";
import { matchCode } from "@/lib/match";

const bodySchema = z.object({ codes: z.array(z.string().max(200)).min(1).max(2000) });

export async function POST(req: Request) {
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Передайте от 1 до 2000 кодов, каждый не длиннее 200 знаков." }, { status: 400 });
  return Response.json({ results: body.data.codes.map(matchCode) });
}
