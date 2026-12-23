"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { COVERAGE_LABEL, GROUP_LABEL, SKU_KIND_LABEL, VERIFIED_LABEL } from "@/domain/labels";
import type { Coverage, SpecGroup, SpecLine } from "@/domain/schemas";
import { errorText, matchCodes } from "@/lib/api-client";
import { num, revText } from "@/lib/format";
import { GROUPS, rematchPatch, revisionWarning } from "@/lib/rfq-draft";
import { parseQty, parseRev } from "@/lib/rfq-import";
import { Icon } from "../ui/icon";
import { CoverageMark } from "../ui/status";
import { CommitField } from "./commit-field";

/** Одна сетка на шапку и строки. */
export const LINE_GRID = "lg:grid-cols-[2.5rem_minmax(9rem,1.1fr)_minmax(11rem,1.6fr)_minmax(9rem,1.1fr)_5.5rem_4rem_6rem_11rem_2.25rem]";

type Props = { pos: string; line: SpecLine; onChange: (patch: Partial<SpecLine>) => void; onRemove: () => void };

export function LineItem({ pos, line, onChange, onRemove }: Props) {
  const id = useId();
  const [state, setState] = useState<{ busy: boolean; problem: string; similar: { id: string; sku: string; name: string }[] }>({ busy: false, problem: "", similar: [] });
  const warning = revisionWarning(line);

  const turn = useRef(0);
  const rematch = async (requested: string) => {
    const mine = ++turn.current;
    onChange({ requested });
    setState({ busy: true, problem: "", similar: [] });
    try {
      const [m] = await matchCodes([requested]);
      // Ответ на прежний код мог прийти позже нового.
      if (mine !== turn.current) return;
      if (m) onChange(rematchPatch(line, m));
      setState({ busy: false, problem: "", similar: m?.kind === "none" ? m.suggestions : [] });
    } catch (e) {
      if (mine === turn.current) setState({ busy: false, problem: errorText(e), similar: [] });
    }
  };
  const setQty = (v: string) => { const qty = parseQty(v); if (qty === null) return "Число больше нуля"; onChange({ qty }); };
  const setRev = (v: string) => {
    const project_rev = v.trim() ? parseRev(v) : null;
    if (v.trim() && !project_rev) return "Вид: 04.2026";
    onChange({ project_rev });
  };
  const status = line.match?.verified_status;

  return (
    <li className="border-b border-line py-4 lg:py-3">
      <div className={`grid grid-cols-2 gap-2 lg:items-start ${LINE_GRID}`}>
        <span className="col-span-2 font-mono font-medium lg:col-span-1 lg:pt-2">{pos}</span>
        <div className="col-span-2 lg:col-span-1"><CommitField compact label="Код по проекту" value={line.requested} maxLength={200} className="font-mono" onCommit={(v) => { void rematch(v.trim()); }} /></div>
        <div className="col-span-2 lg:col-span-1"><CommitField compact label="Наименование" value={line.name} maxLength={500} onCommit={(v) => onChange({ name: v.trim() })} /></div>
        <div className="col-span-2 min-w-0 text-sm lg:col-span-1 lg:pt-2">
          <span className="label lg:hidden">Подобрано</span>
          {state.busy ? <span className="text-muted">Поиск…</span> : line.match ? (
            <>
              <Link href={`/catalog/${line.match.id}`} prefetch={false} className="code">{line.match.sku}</Link>
              {line.match.sku_kind !== "article" && <span className="block text-2xs text-muted">{SKU_KIND_LABEL[line.match.sku_kind]}</span>}
            </>
          ) : <span className="text-muted">в базе нет</span>}
        </div>
        <CommitField compact label="Количество" value={num(line.qty)} inputMode="decimal" className="font-mono" onCommit={setQty} />
        <CommitField compact label="Единица" value={line.unit} maxLength={20} onCommit={(v) => { if (!v.trim()) return "Укажите"; onChange({ unit: v.trim() }); }} />
        <CommitField compact label="Редакция в проекте" value={line.project_rev ? revText(line.project_rev) : ""} placeholder="ММ.ГГГГ" className="font-mono" onCommit={setRev} />
        <div>
          <label htmlFor={`${id}-c`} className="label lg:sr-only">Статус подбора</label>
          <select id={`${id}-c`} className="field" value={line.coverage} onChange={(e) => onChange({ coverage: e.target.value as Coverage })}>
            {Object.entries(COVERAGE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button type="button" className="btn col-span-2 lg:col-span-1 lg:bg-transparent lg:px-0" onClick={onRemove} aria-label={`Удалить позицию ${pos}`}><Icon name="close" className="hidden size-4.5 lg:block" /><span className="lg:hidden">Удалить</span></button>
      </div>

      <div className="mt-2 grid gap-2 text-sm lg:ml-[3rem]">
        {line.coverage !== "matched" && <div><CoverageMark status={line.coverage} /></div>}
        {line.tail && <p>Исполнение «<span className="font-mono">{line.tail}</span>» не проверено: в базе есть только параметры {line.match?.sku_kind === "order_block" ? "коммутационного блока" : "типа"} {line.match?.sku}.</p>}
        {(status === "conflict" || status === "needs_passport") && <p>{VERIFIED_LABEL[status]}. <Link href={`/catalog/${line.match?.id}`} prefetch={false} className="link">Посмотреть параметры</Link></p>}
        {warning && <p className="note py-2">{warning} {line.match?.datasheet_id && <Link className="link" href={`/docs/${line.match.datasheet_id}`} prefetch={false}>Редакции каталога</Link>}</p>}
        {state.problem && <p className="note-error py-2" role="alert">Подбор не выполнен. {state.problem} <button type="button" className="link" onClick={() => void rematch(line.requested)}>Повторить</button></p>}
        {state.similar.length > 0 && <p>Похожие коды, не аналоги: {state.similar.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link href={`/catalog/${s.id}`} prefetch={false} className="link font-mono" title={s.name}>{s.sku}</Link></span>)}.</p>}
        {line.coverage === "needs_deviation" && <CommitField multiline label="Отклонения от проекта" value={line.deviation} maxLength={2000} onCommit={(v) => onChange({ deviation: v.trim() })} />}
        <details className="group" open={line.note !== "" || undefined}>
          <summary className="w-fit text-xs text-muted transition-colors hover:text-ink">Раздел и примечание</summary>
          <div className="mt-1 grid gap-2 sm:grid-cols-[14rem_minmax(0,1fr)]">
            <div>
              <label htmlFor={`${id}-g`} className="label">Раздел</label>
              <select id={`${id}-g`} className="field" value={line.group} onChange={(e) => onChange({ group: e.target.value as SpecGroup })}>
                {GROUPS.map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
              </select>
            </div>
            <CommitField label="Примечание" value={line.note} maxLength={1000} onCommit={(v) => onChange({ note: v.trim() })} />
          </div>
        </details>
      </div>
    </li>
  );
}
