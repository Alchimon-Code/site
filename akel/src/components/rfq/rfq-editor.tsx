"use client";

import Link from "next/link";
import { useState } from "react";
import { COVERAGE_LABEL, GROUP_LABEL } from "@/domain/labels";
import type { Coverage, RfqHeader, SpecLine } from "@/domain/schemas";
import { EMPTY_DRAFT, HEADER_LABEL, numbered } from "@/lib/rfq-draft";
import { updateDraft, useRfq } from "@/lib/rfq-store";
import { AddLine } from "./add-line";
import { CommitField } from "./commit-field";
import { ImportPanel } from "./import-panel";
import { LINE_GRID, LineItem } from "./line-item";
import { SendPanel } from "./send-panel";
import { SpecPrint } from "./spec-print";

const patchLine = (id: string, patch: Partial<SpecLine>) =>
  updateDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));

const FIELD_PROPS: Partial<Record<keyof RfqHeader, { type?: string; inputMode?: "numeric"; autoComplete?: string }>> = {
  company: { autoComplete: "organization" }, inn: { inputMode: "numeric" }, person: { autoComplete: "name" },
  email: { type: "email", autoComplete: "email" }, phone: { type: "tel", autoComplete: "tel" }, deadline: { type: "date" },
};
const MAX: Record<keyof RfqHeader, number> = { company: 200, inn: 12, person: 200, email: 200, phone: 50, project: 300, project_code: 100, delivery: 300, deadline: 10, comment: 3000 };

export function RfqEditor({ initialCode }: { initialCode: string }) {
  const { status, draft, problem } = useRfq();
  const [undo, setUndo] = useState<{ lines: SpecLine[]; text: string } | null>(null);
  const [show, setShow] = useState<Coverage | null>(null);

  const remove = (line: SpecLine, pos: string) => {
    setUndo({ lines: draft.lines, text: `Позиция ${pos} удалена.` });
    updateDraft((d) => ({ ...d, lines: d.lines.filter((l) => l.id !== line.id) }));
  };
  const clear = () => {
    setUndo({ lines: draft.lines, text: `Удалено позиций: ${draft.lines.length}.` });
    updateDraft((d) => ({ ...d, lines: EMPTY_DRAFT.lines }));
  };
  const count = (c: Coverage) => draft.lines.filter((l) => l.coverage === c).length;
  const filter = show && count(show) ? show : null;

  return (
    <>
      <div className="print:hidden">
        <h1>Заявка</h1>
        <p className="mt-1 max-w-[85ch] text-muted">Спецификация хранится в этом браузере. Код сверяется с базой целиком; если точного совпадения нет, строка получает статус «Нужен аналог».</p>
        {problem && <p role="alert" className="note-error mt-3">{problem}</p>}

        <section aria-labelledby="add" className="mt-4 border-t border-line-strong pt-3">
          <h2 id="add" className="mb-2">Добавить позиции</h2>
          <AddLine initialCode={initialCode} />
          <details className="mt-1 border-t border-line pt-2">
            <summary className="w-fit font-medium text-blue">Загрузить из файла или списком</summary>
            <div className="mt-3"><ImportPanel /></div>
          </details>
        </section>

        <section aria-labelledby="spec" className="mt-5 border-t border-line-strong pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 id="spec">Спецификация</h2>
            {draft.lines.length > 0 && (
              <>
                <div role="group" aria-label="Показать по статусу" className="flex flex-wrap gap-1.5">
                  <button type="button" aria-pressed={!filter} className="btn min-h-8 px-2 text-xs aria-pressed:border-ink aria-pressed:bg-ral-7035" onClick={() => setShow(null)}>Все <span className="font-mono">{draft.lines.length}</span></button>
                  {(Object.keys(COVERAGE_LABEL) as Coverage[]).map((c) => (
                    <button key={c} type="button" aria-pressed={filter === c} disabled={!count(c)} className="btn min-h-8 px-2 text-xs aria-pressed:border-ink aria-pressed:bg-ral-7035" onClick={() => setShow(c)}>{COVERAGE_LABEL[c]} <span className="font-mono">{count(c)}</span></button>
                  ))}
                </div>
                <button type="button" className="btn-text ml-auto text-xs" onClick={clear}>Очистить</button>
              </>
            )}
          </div>
          <p role="status" className={undo ? "note mt-2" : ""}>
            {undo && <>{undo.text} <button type="button" className="link" onClick={() => { updateDraft((d) => ({ ...d, lines: undo.lines })); setUndo(null); }}>Вернуть</button></>}
          </p>
          {status === "loading" && <p role="status" className="mt-3 text-muted">Открываем черновик…</p>}
          {status === "ready" && draft.lines.length === 0 && (
            <p className="mt-3 border border-line-strong px-4 py-6">В заявке пока нет позиций. Введите код выше, загрузите файл или отметьте изделия в <Link href="/catalog" className="link">каталоге</Link>.</p>
          )}
          {draft.lines.length > 0 && (
            <div className="mt-3 border border-line-strong">
              <div aria-hidden className={`sticky top-0 z-20 hidden gap-2 border-b border-line-strong bg-ral-7035 px-2 py-1.5 font-cond text-xs font-semibold lg:grid ${LINE_GRID}`}>
                {["Поз.", "Код по проекту", "Наименование", "Подобрано", "Кол.", "Ед.", "Ред. проекта", "Статус подбора", ""].map((h, i) => <span key={i}>{h}</span>)}
              </div>
              {numbered(draft.lines).map((g) => {
                const lines = g.lines.filter(({ line }) => !filter || line.coverage === filter);
                return lines.length > 0 && (
                  <section key={g.group} aria-label={GROUP_LABEL[g.group]}>
                    <h3 className="border-b border-line bg-panel px-2 py-1">{g.index}. {GROUP_LABEL[g.group]}</h3>
                    <ol>{lines.map(({ pos, line }) => <LineItem key={line.id} pos={pos} line={line} onChange={(p) => patchLine(line.id, p)} onRemove={() => remove(line, pos)} />)}</ol>
                  </section>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="req" className="mt-6 border-t border-line-strong pt-3">
          <h2 id="req">Реквизиты</h2>
          <div className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(HEADER_LABEL) as (keyof RfqHeader)[]).map((k) => (
              <div key={k} className={k === "comment" ? "sm:col-span-2 lg:col-span-3" : ""}>
                <CommitField label={HEADER_LABEL[k]} value={draft.header[k]} maxLength={MAX[k]} multiline={k === "comment"} disabled={status === "loading"} {...FIELD_PROPS[k]}
                  onCommit={(v) => updateDraft((d) => ({ ...d, header: { ...d.header, [k]: v.trim() } }))} />
              </div>
            ))}
          </div>
        </section>
        <div className="mt-6 border-t border-line-strong pt-3"><SendPanel draft={draft} /></div>
      </div>
      <SpecPrint draft={draft} />
    </>
  );
}
