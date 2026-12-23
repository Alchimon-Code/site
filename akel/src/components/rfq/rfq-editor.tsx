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
      <div className="shell py-8 lg:py-10 print:hidden">
        <h1>Заявка</h1>
        <p className="mt-2 max-w-[75ch] text-muted">Спецификация хранится в этом браузере. Код сверяется с базой целиком; если точного совпадения нет, строка получает статус «Нужен аналог».</p>
        {problem && <p role="alert" className="note-error mt-3">{problem}</p>}

        <section aria-labelledby="add" className="surface mt-6 p-4 sm:p-6">
          <h2 id="add" className="mb-4">Добавить позиции</h2>
          <AddLine initialCode={initialCode} />
          <details className="mt-2 border-t border-line-strong pt-4">
            <summary className="w-fit text-sm font-medium transition-colors hover:text-accent">Загрузить из файла или списком</summary>
            <div className="mt-3"><ImportPanel /></div>
          </details>
        </section>

        <section aria-labelledby="spec" className="mt-12">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 id="spec">Спецификация</h2>
            {draft.lines.length > 0 && (
              <>
                <div role="group" aria-label="Показать по статусу" className="flex flex-wrap gap-1.5">
                  <button type="button" aria-pressed={!filter} className="btn min-h-9 px-3 aria-pressed:bg-ink aria-pressed:text-white" onClick={() => setShow(null)}>Все <span className="opacity-70">{draft.lines.length}</span></button>
                  {(Object.keys(COVERAGE_LABEL) as Coverage[]).map((c) => (
                    <button key={c} type="button" aria-pressed={filter === c} disabled={!count(c)} className="btn min-h-9 px-3 aria-pressed:bg-ink aria-pressed:text-white" onClick={() => setShow(c)}>{COVERAGE_LABEL[c]} <span className="opacity-70">{count(c)}</span></button>
                  ))}
                </div>
                <button type="button" className="btn-text ml-auto" onClick={clear}>Очистить</button>
              </>
            )}
          </div>
          <p role="status" className={undo ? "note mt-2" : ""}>
            {undo && <>{undo.text} <button type="button" className="link" onClick={() => { updateDraft((d) => ({ ...d, lines: undo.lines })); setUndo(null); }}>Вернуть</button></>}
          </p>
          {status === "loading" && <p role="status" className="mt-3 text-muted">Открываем черновик…</p>}
          {status === "ready" && draft.lines.length === 0 && (
            <p className="surface mt-4 px-6 py-10">В заявке пока нет позиций. Введите код выше, загрузите файл или отметьте изделия в <Link href="/catalog" className="link">каталоге</Link>.</p>
          )}
          {draft.lines.length > 0 && (
            <div className="mt-4">
              <div aria-hidden className={`sticky top-16 z-20 hidden gap-2 border-b border-line-strong bg-white py-2.5 text-xs font-medium text-muted lg:grid ${LINE_GRID}`}>
                {["Поз.", "Код по проекту", "Наименование", "Подобрано", "Кол.", "Ед.", "Ред. проекта", "Статус подбора", ""].map((h, i) => <span key={i}>{h}</span>)}
              </div>
              {numbered(draft.lines).map((g) => {
                const lines = g.lines.filter(({ line }) => !filter || line.coverage === filter);
                return lines.length > 0 && (
                  <section key={g.group} aria-label={GROUP_LABEL[g.group]}>
                    <h3 className="border-b border-line pt-6 pb-2">{g.index}. {GROUP_LABEL[g.group]}</h3>
                    <ol>{lines.map(({ pos, line }) => <LineItem key={line.id} pos={pos} line={line} onChange={(p) => patchLine(line.id, p)} onRemove={() => remove(line, pos)} />)}</ol>
                  </section>
                );
              })}
            </div>
          )}
        </section>

        <div className="mt-14 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <section aria-labelledby="req">
          <h2 id="req">Реквизиты</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(Object.keys(HEADER_LABEL) as (keyof RfqHeader)[]).map((k) => (
              <div key={k} className={k === "comment" ? "sm:col-span-2" : ""}>
                <CommitField label={HEADER_LABEL[k]} value={draft.header[k]} maxLength={MAX[k]} multiline={k === "comment"} disabled={status === "loading"} {...FIELD_PROPS[k]}
                  onCommit={(v) => updateDraft((d) => ({ ...d, header: { ...d.header, [k]: v.trim() } }))} />
              </div>
            ))}
          </div>
        </section>
        <SendPanel draft={draft} />
        </div>
      </div>
      <SpecPrint draft={draft} />
    </>
  );
}
