"use client";

import Link from "next/link";
import { useState } from "react";
import { DOC_TYPE_LABEL } from "@/domain/labels";
import type { DocumentRevision, EngineeringDocument } from "@/domain/schemas";
import { errorText, request, saveBlob } from "@/lib/api-client";
import { DOC_TYPES, revisionKey } from "@/lib/docs";
import { dateText } from "@/lib/format";
import { ARCHIVE_MAX_DOCS } from "@/lib/limits";
import { moveByRow } from "../ui/rove";

type Props = { documents: EngineeringDocument[]; preselected: string[]; familyNames: Record<string, string>; contact: string; today: string };

export function DocsView({ documents, preselected, familyNames, contact, today }: Props) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(documents.filter((d) => preselected.includes(d.id)).map((d) => revisionKey(d, d.revisions[0]!))),
  );
  const [job, setJob] = useState<{ kind: "idle" } | { kind: "busy" } | { kind: "done" | "error"; text: string }>({ kind: "idle" });
  const toggle = (key: string) => setSelected((old) => { const next = new Set(old); if (!next.delete(key)) next.add(key); return next; });
  const query = [...selected].map((k) => `doc=${encodeURIComponent(k)}`).join("&");

  const download = async () => {
    setJob({ kind: "busy" });
    try {
      const res = await request(`/api/docs/archive?${query}`);
      const missing = Number(res.headers.get("x-archive-missing"));
      saveBlob(await res.blob(), "akel-docs.zip");
      setJob({ kind: "done", text: missing ? `Архив скачан, но не вошло файлов: ${missing}. Причины указаны в manifest.csv.` : "Архив скачан, внутри есть manifest.csv с контрольными суммами." });
    } catch (e) {
      setJob({ kind: "error", text: errorText(e) });
    }
  };

  return (
    <>
      <div className="grid-scroll mt-4" tabIndex={0} role="region" aria-label="Реестр документов">
        <table className="grid-table min-w-[62rem]">
          <thead>
            <tr>
              <th scope="col" className="pin pl-9!">Документ</th><th scope="col">Серии</th><th scope="col">Редакция</th><th scope="col">Действует до</th>
              <th scope="col">Формат</th><th scope="col">Стандарты</th><th scope="col">Файл</th>
            </tr>
          </thead>
          {DOC_TYPES.map((type) => {
            const list = documents.filter((d) => d.type === type);
            return (
              <tbody key={type} onKeyDown={moveByRow}>
                <tr className="group-row"><th colSpan={7} scope="rowgroup">{DOC_TYPE_LABEL[type]}</th></tr>
                {list.length === 0 && (
                  <tr><td colSpan={7}>На сайте производителя файлов не найдено. Запросите их: <a className="link font-mono" href={`mailto:${contact}?subject=${encodeURIComponent(DOC_TYPE_LABEL[type])}`}>{contact}</a>.</td></tr>
                )}
                {list.flatMap((d) => d.revisions.map((r, i) => (
                  <Row key={revisionKey(d, r)} d={d} r={r} current={i === 0} names={familyNames} today={today}
                    checked={selected.has(revisionKey(d, r))} onToggle={() => toggle(revisionKey(d, r))} />
                )))}
              </tbody>
            );
          })}
        </table>
      </div>
      {selected.size > 0 && (
        <div role="region" aria-label="Скачать выбранное" className="sticky bottom-0 z-40 -mx-4 mt-4 flex flex-wrap items-center gap-2 border-t-2 border-blue bg-white px-4 py-2 print:hidden">
          <span className="mr-2">Выбрано файлов: <span className="font-mono">{selected.size}</span></span>
          <button type="button" className="btn btn-main" disabled={job.kind === "busy" || selected.size > ARCHIVE_MAX_DOCS} onClick={download}>{job.kind === "busy" ? "Собираем архив…" : "Скачать ZIP"}</button>
          <a className="btn" href={`/api/docs/archive?${query}&format=manifest`} download>Только манифест</a>
          <button type="button" className="btn-text" onClick={() => { setSelected(new Set()); setJob({ kind: "idle" }); }}>Снять выбор</button>
          <span role="status" className={`text-xs ${job.kind === "error" ? "text-red" : ""}`}>
            {selected.size > ARCHIVE_MAX_DOCS ? `В один архив входит не больше ${ARCHIVE_MAX_DOCS} файлов.` : job.kind === "done" || job.kind === "error" ? job.text : job.kind === "busy" ? "Файлы скачиваются с сайта производителя, это может занять несколько минут." : ""}
          </span>
        </div>
      )}
    </>
  );
}

function Row({ d, r, current, names, today, checked, onToggle }: {
  d: EngineeringDocument; r: DocumentRevision; current: boolean; names: Record<string, string>; today: string; checked: boolean; onToggle: () => void;
}) {
  const expired = r.valid_until !== null && r.valid_until < today;
  const several = d.revisions.length > 1;
  return (
    <tr className={checked ? "[&>*]:bg-blue-soft!" : ""}>
      <th scope="row" className="pin max-w-60 font-normal sm:max-w-96">
        <span className="flex gap-3">
          <input type="checkbox" className="check mt-px print:hidden" checked={checked} onChange={onToggle} aria-label={`Выбрать: ${d.title}${r.rev ? `, редакция ${r.rev}` : ""}`} />
          <span className={current ? "" : "text-muted"}>
            {current ? <Link href={`/docs/${d.id}`} prefetch={false} className="font-medium text-blue hover:underline">{d.title}</Link> : <span className="pl-4">прежняя редакция</span>}
            {r.note && <span className="block text-2xs text-muted">{r.note}</span>}
          </span>
        </span>
      </th>
      <td className="max-w-56">{current && (d.families.length ? d.families.map((f) => names[f]).join(", ") : <span className="text-muted">вся продукция</span>)}</td>
      <td className="whitespace-nowrap">
        {r.rev ? <span className="font-mono">{r.rev}</span> : <span className="text-muted">не указана</span>}
        {several && <span className="block text-2xs text-muted">{current ? "действующая" : "заменена"}</span>}
      </td>
      <td className="whitespace-nowrap">
        {r.valid_until ? <span className={`font-mono ${expired ? "text-red" : ""}`}>{dateText(r.valid_until)}</span> : <span className="text-muted">{d.type === "certificate" ? "не указано" : "—"}</span>}
        {expired && <span className="block text-2xs text-red">срок истёк</span>}
      </td>
      <td className="font-mono">{r.file_format}</td>
      <td className="max-w-56">{current && (d.standard_ref.length ? d.standard_ref.join(", ") : <span className="text-muted">не указаны</span>)}</td>
      <td className="max-w-64"><a href={r.url} className="link break-all">{r.file_name}</a></td>
    </tr>
  );
}
