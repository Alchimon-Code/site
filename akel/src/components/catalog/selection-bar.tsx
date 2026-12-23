"use client";

import Link from "next/link";
import { useState } from "react";
import { errorText } from "@/lib/api-client";
import { addToDraft } from "@/lib/rfq-actions";
import { COMPARE_MAX } from "@/lib/limits";
import type { RowView } from "@/lib/row-view";

export function SelectionBar({ rows, onClear }: { rows: RowView[]; onClear: () => void }) {
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const canCompare = rows.length >= 2 && rows.length <= COMPARE_MAX;
  const docs = [...new Set(rows.flatMap((r) => r.datasheet ?? []))];

  const add = async () => {
    setBusy(true);
    try {
      await addToDraft(rows.map((r) => ({ requested: r.sku, name: r.name, qty: 1 })));
      setMessage({ error: false, text: `Добавлено в заявку: ${rows.length}.` });
    } catch (e) {
      setMessage({ error: true, text: `Позиции не добавлены. ${errorText(e)}` });
    }
    setBusy(false);
  };

  return (
    <div role="region" aria-label="Действия с выбранными" className="sticky bottom-0 z-40 -mx-4 mt-4 flex flex-wrap items-center gap-2 border-t-2 border-blue bg-white px-4 py-2 print:hidden">
      <span className="mr-2">Выбрано: <span className="font-mono">{rows.length}</span></span>
      <button type="button" className="btn btn-main" disabled={busy} onClick={add}>В заявку</button>
      {canCompare ? <Link className="btn" href={`/compare?${rows.map((r) => `id=${r.id}`).join("&")}`}>Сравнить</Link>
        : <span className="text-xs text-muted">Для сравнения выберите от 2 до {COMPARE_MAX}</span>}
      {docs.length > 0 && <Link className="btn" href={`/docs?${docs.map((d) => `sel=${d}`).join("&")}`}>Каталоги: {docs.length}</Link>}
      <button type="button" className="btn-text" onClick={onClear}>Снять выбор</button>
      <span role="status" className={message?.error ? "text-red" : ""}>{message?.text} {message && !message.error && <Link className="link" href="/rfq">Открыть заявку</Link>}</span>
    </div>
  );
}
