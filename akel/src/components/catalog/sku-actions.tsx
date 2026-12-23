"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { errorText } from "@/lib/api-client";
import { addToDraft } from "@/lib/rfq-actions";
import { parseQty } from "@/lib/rfq-import";

export function SkuActions({ id, sku, name }: { id: string; sku: string; name: string }) {
  const [qty, setQty] = useState("1");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const n = parseQty(qty);
    if (n === null) { setMessage({ error: true, text: "Введите количество больше нуля." }); return; }
    setBusy(true);
    try {
      await addToDraft([{ requested: sku, name, qty: n }]);
      setMessage({ error: false, text: "Добавлено." });
    } catch (err) {
      setMessage({ error: true, text: errorText(err) });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={add} className="flex flex-wrap items-end gap-2">
      <div className="w-24">
        <label htmlFor="qty" className="label">Количество</label>
        <input id="qty" className="field font-mono" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} aria-invalid={message?.error || undefined} aria-describedby="qty-msg" />
      </div>
      <button className="btn btn-main" disabled={busy}>В заявку</button>
      <Link className="btn" href={`/compare?id=${id}`}>Сравнить</Link>
      <p id="qty-msg" role="status" className={`w-full text-xs ${message?.error ? "text-red" : ""}`}>
        {message?.text} {message && !message.error && <Link href="/rfq" className="link">Открыть заявку</Link>}
      </p>
    </form>
  );
}
