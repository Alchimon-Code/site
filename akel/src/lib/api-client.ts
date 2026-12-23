import type { MatchResult } from "./match";

/** Ответ сервера с ошибкой несёт текст для пользователя в поле error. */
async function fail(res: Response): Promise<never> {
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new Error(body?.error ?? `Сервер ответил ошибкой ${res.status}.`);
}

export async function request(url: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new Error("Нет связи с сервером. Проверьте сеть и повторите.");
  }
  return res.ok ? res : fail(res);
}

export async function matchCodes(codes: string[]): Promise<MatchResult[]> {
  const res = await request("/api/match", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codes }) });
  return ((await res.json()) as { results: MatchResult[] }).results;
}

export function saveBlob(blob: Blob, name: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export const errorText = (e: unknown): string => (e instanceof Error ? e.message : "Неизвестная ошибка.");
