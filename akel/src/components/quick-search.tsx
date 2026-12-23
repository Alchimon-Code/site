"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { CrossReference, SkuBrief } from "@/domain/schemas";
import { errorText, request } from "@/lib/api-client";

type Found = { items: SkuBrief[]; total: number; cross: CrossReference | null };
type State = { kind: "idle" } | { kind: "loading" } | { kind: "error"; text: string } | { kind: "done"; q: string; data: Found };

export function QuickSearch() {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [state, setState] = useState<State>({ kind: "idle" });

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || t.matches("input, textarea, select")) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (!query) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      setState({ kind: "loading" });
      try {
        const res = await request(`/api/search?q=${encodeURIComponent(query)}`, { signal: abort.signal });
        const data = (await res.json()) as Found;
        if (!abort.signal.aborted) setState({ kind: "done", q: query, data });
      } catch (e) {
        if (!abort.signal.aborted) setState({ kind: "error", text: errorText(e) });
      }
    }, 150);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [q]);

  const items = state.kind === "done" ? state.data.items : [];
  const close = () => { setOpen(false); setActive(-1); };
  const go = (href: string) => { close(); setQ(""); setState({ kind: "idle" }); input.current?.blur(); router.push(href); };
  const submit = () => {
    const hit = items[active];
    if (hit) go(`/catalog/${hit.id}`);
    else if (q.trim()) go(`/catalog?q=${encodeURIComponent(q.trim())}`);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") { if (open) { e.preventDefault(); close(); } return; }
    if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || !items.length) return;
    e.preventDefault();
    setOpen(true);
    const step = e.key === "ArrowDown" ? 1 : -1;
    setActive((a) => (a + step + items.length + 1) % (items.length + 1) === items.length ? -1 : (a + step + items.length + 1) % (items.length + 1));
  };

  const cross = state.kind === "done" ? state.data.cross : null;
  const show = open && q.trim() !== "" && state.kind !== "idle";
  return (
    <form
      role="search"
      action="/catalog"
      className="relative w-full lg:max-w-md"
      onSubmit={(e) => { e.preventDefault(); submit(); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}
    >
      <label htmlFor={id} className="sr-only">Поиск по коду, наименованию или коду заменяемого аппарата</label>
      <input
        ref={input} id={id} name="q" type="search" autoComplete="off" spellCheck={false} value={q}
        placeholder="Код или наименование: ВАВ-С16-70" className="field font-mono"
        role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list" aria-keyshortcuts="/"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); if (!e.target.value.trim()) setState({ kind: "idle" }); }}
        onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
      />
      {show && (
        <div className="absolute inset-x-0 top-full z-50 border border-line-strong bg-white shadow-[0_4px_12px_rgb(27_33_34/0.18)]">
          <ul id={`${id}-list`} role="listbox" aria-label="Найденные позиции">
            {items.map((s, i) => (
              <li key={s.id} id={`${id}-${i}`} role="option" aria-selected={i === active}>
                <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => go(`/catalog/${s.id}`)}
                  className={`flex w-full flex-wrap gap-x-3 px-2 py-1.5 text-left ${i === active ? "bg-blue-soft" : "hover:bg-panel"}`}>
                  <span className="font-mono font-medium text-blue">{s.sku}</span><span className="text-muted">{s.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <p role="status" className="border-t border-line px-2 py-1.5 text-xs text-muted">
            {state.kind === "loading" && "Поиск…"}
            {state.kind === "error" && state.text}
            {state.kind === "done" && (state.data.total ? `Найдено: ${state.data.total}. Enter — весь список.` : cross ? "" : "Такого кода в базе нет. Добавьте его в заявку как позицию без аналога.")}
            {cross && <> Для {cross.from_codes[0]} у производителя есть программа замены: <a className="link" href={cross.to_family === "av2m" ? "/docs/cat-retrofit" : "/docs"}>{cross.to_code}</a>.</>}
          </p>
        </div>
      )}
    </form>
  );
}
