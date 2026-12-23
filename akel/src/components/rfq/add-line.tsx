"use client";

import { useRef, useState, type FormEvent } from "react";
import { GROUP_LABEL } from "@/domain/labels";
import type { SpecGroup } from "@/domain/schemas";
import { errorText } from "@/lib/api-client";
import { addToDraft } from "@/lib/rfq-actions";
import { GROUPS } from "@/lib/rfq-draft";
import { parseQty, parseRev } from "@/lib/rfq-import";

export function AddLine({ initialCode }: { initialCode: string }) {
  const code = useRef<HTMLInputElement>(null);
  const [v, setV] = useState({ requested: initialCode, name: "", qty: "1", rev: "", group: "main" as SpecGroup });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ error: false, text: "" });
  const bind = (k: "requested" | "name" | "qty" | "rev") => ({ value: v[k], onChange: (e: { target: HTMLInputElement }) => setV({ ...v, [k]: e.target.value }) });

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const qty = parseQty(v.qty);
    const rev = v.rev.trim() ? parseRev(v.rev) : null;
    if (!v.requested.trim() && !v.name.trim()) return setMessage({ error: true, text: "Введите код или наименование." });
    if (qty === null) return setMessage({ error: true, text: "Введите количество больше нуля." });
    if (v.rev.trim() && !rev) return setMessage({ error: true, text: "Редакцию укажите в виде 04.2026." });
    setBusy(true);
    try {
      await addToDraft([{ requested: v.requested.trim(), name: v.name.trim(), qty, group: v.group, project_rev: rev }]);
      setMessage({ error: false, text: `Добавлено: ${v.requested.trim() || v.name.trim()}.` });
      setV({ ...v, requested: "", name: "", qty: "1" });
      code.current?.focus();
    } catch (err) {
      setMessage({ error: true, text: errorText(err) });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={add} className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(10rem,1.2fr)_minmax(12rem,1.8fr)_6rem_8rem_12rem_auto]">
      <div className="col-span-2 lg:col-span-1"><label className="label" htmlFor="a-code">Код</label><input ref={code} id="a-code" className="field font-mono" maxLength={200} {...bind("requested")} /></div>
      <div className="col-span-2 lg:col-span-1"><label className="label" htmlFor="a-name">Наименование</label><input id="a-name" className="field" maxLength={500} {...bind("name")} /></div>
      <div><label className="label" htmlFor="a-qty">Количество</label><input id="a-qty" className="field font-mono" inputMode="decimal" {...bind("qty")} /></div>
      <div><label className="label" htmlFor="a-rev">Редакция проекта</label><input id="a-rev" className="field font-mono" placeholder="ММ.ГГГГ" {...bind("rev")} /></div>
      <div><label className="label" htmlFor="a-group">Раздел</label>
        <select id="a-group" className="field" value={v.group} onChange={(e) => setV({ ...v, group: e.target.value as SpecGroup })}>{GROUPS.map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}</select>
      </div>
      <button className="btn btn-main" disabled={busy}>Добавить</button>
      <p role="status" className={`col-span-full empty:hidden text-sm ${message.error ? "text-red" : "text-muted"}`}>{message.text}</p>
    </form>
  );
}
