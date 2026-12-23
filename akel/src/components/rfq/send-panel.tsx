"use client";

import { useState } from "react";
import { GENERAL_EMAIL } from "@/content/company";
import type { RfqDraft } from "@/domain/schemas";
import { errorText, saveBlob } from "@/lib/api-client";
import { toCsv, type Cell } from "@/lib/csv";
import { deviationRows, draftIssues, headerRows, HEADER_LABEL, specRows } from "@/lib/rfq-draft";
import { toSheet } from "@/lib/table-export";
import { PrintButton } from "../ui/print-button";

const fileName = (d: RfqDraft) => `zayavka-akel${d.header.project_code ? `-${d.header.project_code.replace(/[^\p{L}\p{N}.-]+/gu, "_")}` : ""}`;

async function xlsx(draft: RfqDraft): Promise<Blob> {
  const { default: write } = await import("write-excel-file/browser");
  const widths = (list: number[]) => list.map((width) => ({ width }));
  const sheets = [
    { data: toSheet(specRows(draft)), sheet: "Спецификация", columns: widths([7, 22, 40, 30, 22, 26, 12, 9, 8, 24, 12, 14, 50, 30]), stickyRowsCount: 1 },
    { data: toSheet([["Реквизит", "Значение"] as Cell[], ...headerRows(draft.header)]), sheet: "Реквизиты", columns: widths([24, 60]) },
  ];
  const deviations = deviationRows(draft);
  if (deviations.length > 1) sheets.push({ data: toSheet(deviations), sheet: "Лист отклонений", columns: widths([7, 30, 22, 70, 30]) });
  return write(sheets).toBlob();
}

function mailHref(draft: RfqDraft): string {
  const contacts = [...new Set(draft.lines.map((l) => l.match?.contact ?? GENERAL_EMAIL))];
  const h = draft.header;
  const subject = ["Заявка", h.project, h.project_code].filter(Boolean).join(", ");
  const filled = (["company", "inn", "person", "email", "phone", "project", "project_code", "delivery", "deadline", "comment"] as const).filter((k) => h[k]).map((k) => `${HEADER_LABEL[k]}: ${h[k]}`);
  const body = ["Просим рассчитать оборудование по приложенной спецификации.", "", ...filled, `Позиций: ${draft.lines.length}`].join("\n");
  return `mailto:${contacts.join(",")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function SendPanel({ draft }: { draft: RfqDraft }) {
  const [problem, setProblem] = useState("");
  const issues = draftIssues(draft);
  const docs = [...new Set(draft.lines.flatMap((l) => l.match?.datasheet_id ?? []))];
  const run = async (make: () => Blob | Promise<Blob>, ext: string) => {
    setProblem("");
    try { saveBlob(await make(), `${fileName(draft)}.${ext}`); } catch (e) { setProblem(`Файл не создан. ${errorText(e)}`); }
  };
  return (
    <section aria-labelledby="send" className="surface p-5 sm:p-6 lg:sticky lg:top-24 print:hidden">
      <h2 id="send">Файлы и отправка</h2>
      {issues.length > 0 && <div className="note mt-4"><p className="font-medium">Перед отправкой:</p><ul className="ml-4 list-disc">{issues.map((i) => <li key={i}>{i}</li>)}</ul></div>}
      <p className="mt-4 text-sm text-muted">Сайт заявку не отправляет. Скачайте XLSX, затем откройте письмо: адрес и реквизиты в нём уже заполнены, файл приложите сами.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn btn-main" onClick={() => void run(() => xlsx(draft), "xlsx")}>Скачать XLSX</button>
        {issues.length === 0 ? <a className="btn bg-white" href={mailHref(draft)}>Открыть письмо</a> : <button type="button" className="btn bg-white" disabled>Открыть письмо</button>}
        <button type="button" className="btn bg-white" onClick={() => void run(() => new Blob([toCsv(specRows(draft))], { type: "text/csv;charset=utf-8" }), "csv")}>CSV</button>
        <PrintButton className="btn bg-white" />
        {docs.length > 0 && <a className="btn bg-white" href={`/docs?${docs.map((d) => `sel=${d}`).join("&")}`}>Каталоги к заявке: {docs.length}</a>}
      </div>
      {problem && <p role="alert" className="mt-2 text-red">{problem}</p>}
    </section>
  );
}
