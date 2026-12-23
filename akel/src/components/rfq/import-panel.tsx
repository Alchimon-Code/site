"use client";

import { useState } from "react";
import { GROUP_LABEL } from "@/domain/labels";
import { errorText } from "@/lib/api-client";
import { decodeText, parseCsv } from "@/lib/csv";
import { num, plural } from "@/lib/format";
import { RFQ_MAX_LINES } from "@/lib/limits";
import { addToDraft } from "@/lib/rfq-actions";
import { detectMapping, FIELD_LABEL, IMPORT_FIELDS, IMPORT_MAX_BYTES, readLines, type Mapping } from "@/lib/rfq-import";

type Table = { name: string; rows: string[][]; mapping: Mapping; headerRow: number | null };

const cellText = (v: unknown): string => (v === null || v === undefined ? "" : v instanceof Date ? `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, "0")}` : String(v).trim());

async function readFile(file: File): Promise<string[][]> {
  if (file.size > IMPORT_MAX_BYTES) throw new Error("Файл больше 5 МБ. Оставьте в нём только лист спецификации.");
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    const rows = await readSheet(file).catch(() => { throw new Error("Файл XLSX не читается. Сохраните его заново в Excel или выгрузите в CSV."); });
    return rows.map((r) => r.map(cellText)).filter((r) => r.some(Boolean));
  }
  if (/\.xls$/i.test(file.name)) throw new Error("Старый формат XLS не поддерживается. Сохраните файл как XLSX или CSV.");
  if (!/\.(csv|txt|tsv)$/i.test(file.name)) throw new Error("Поддерживаются файлы CSV и XLSX.");
  return parseCsv(decodeText(await file.arrayBuffer()));
}

const PREVIEW = 6;

export function ImportPanel() {
  const [text, setText] = useState("");
  const [table, setTable] = useState<Table | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ error: false, text: "" });

  const load = (name: string, rows: string[][]) => {
    if (!rows.length) throw new Error("В файле нет заполненных строк.");
    setTable({ name, rows, ...detectMapping(rows) });
    setMessage({ error: false, text: "" });
  };
  const guard = async (run: () => Promise<void> | void) => {
    setBusy(true);
    try { await run(); } catch (e) { setMessage({ error: true, text: errorText(e) }); }
    setBusy(false);
  };

  const result = table ? readLines(table.rows, table.mapping, table.headerRow) : null;
  const width = table ? Math.max(...table.rows.map((r) => r.length)) : 0;
  const heads = table?.headerRow !== null && table ? table.rows[table.headerRow]! : [];
  const tooMany = (result?.lines.length ?? 0) > RFQ_MAX_LINES;
  const noSource = table !== null && table.mapping.requested === null && table.mapping.name === null;

  if (table && result)
    return (
      <div className="grid gap-3">
        <p><span className="font-medium">{table.name}</span>: {result.lines.length} {plural(result.lines.length, "позиция", "позиции", "позиций")}{result.headings > 0 && `, строк-разделов: ${result.headings}`}{table.headerRow === null && ". Заголовки столбцов не найдены, проверьте соответствие"}</p>
        <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          <legend className="label">Какой столбец файла куда попадёт</legend>
          {IMPORT_FIELDS.map((f) => (
            <div key={f}>
              <label className="label" htmlFor={`m-${f}`}>{FIELD_LABEL[f]}</label>
              <select id={`m-${f}`} className="field" value={table.mapping[f] ?? ""} onChange={(e) => setTable({ ...table, mapping: { ...table.mapping, [f]: e.target.value === "" ? null : Number(e.target.value) } })}>
                <option value="">нет в файле</option>
                {Array.from({ length: width }, (_, i) => <option key={i} value={i}>{heads[i] ? heads[i].slice(0, 40) : `Столбец ${i + 1}`}</option>)}
              </select>
            </div>
          ))}
        </fieldset>
        <div className="grid-scroll max-h-60 bg-white" tabIndex={0} role="region" aria-label="Первые строки импорта">
          <table className="grid-table min-w-[36rem]">
            <thead><tr><th scope="col">Код</th><th scope="col">Наименование</th><th scope="col">Кол.</th><th scope="col">Ед.</th><th scope="col">Раздел</th></tr></thead>
            <tbody>{result.lines.slice(0, PREVIEW).map((l, i) => <tr key={i}><td className="font-mono">{l.requested || <span className="font-sans text-muted">нет</span>}</td><td>{l.name}</td><td className="font-mono">{num(l.qty)}</td><td>{l.unit}</td><td>{GROUP_LABEL[l.group ?? "main"]}</td></tr>)}</tbody>
          </table>
        </div>
        {result.lines.length > PREVIEW && <p className="text-xs text-muted">Показаны первые {PREVIEW}.</p>}
        {result.warnings.map((w) => <p key={w} className="note">{w}</p>)}
        {noSource && <p className="note">Укажите столбец с кодом или наименованием.</p>}
        {tooMany && <p className="note-error">За один раз можно загрузить {RFQ_MAX_LINES} строк. Разделите файл.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-main" disabled={busy || !result.lines.length || tooMany || noSource}
            onClick={() => void guard(async () => { const n = await addToDraft(result.lines); setTable(null); setText(""); setMessage({ error: false, text: `Загружено позиций: ${n}.` }); })}>
            {busy ? "Подбор позиций…" : "Загрузить и подобрать"}
          </button>
          <button type="button" className="btn bg-white" onClick={() => { setTable(null); setMessage({ error: false, text: "" }); }}>Отменить</button>
          {message.error && <span role="alert" className="text-red">{message.text}</span>}
        </div>
      </div>
    );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <label htmlFor="i-file" className="label">Файл CSV или XLSX, до 5 МБ, читается первый лист</label>
        <input id="i-file" type="file" accept=".csv,.txt,.tsv,.xlsx,.xls" disabled={busy}
          className="field file:mr-3 file:rounded-sm file:border-0 file:bg-plate file:text-sm file:font-medium file:px-3 file:py-1"
          onChange={(e) => { const file = e.target.files?.[0]; if (file) void guard(async () => load(file.name, await readFile(file))); }} />
        <p className="mt-2 text-xs text-muted">Распознаётся спецификация по форме 1 ГОСТ 21.110 и выгрузка этой заявки. Файл не покидает браузер, на сервер уходят только коды.</p>
      </div>
      <div>
        <label htmlFor="i-text" className="label">Или вставьте строки: код и количество, скопированные из таблицы</label>
        <textarea id="i-text" className="field font-mono" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={"300053\t12\nВАВ-С16-70ВГ~ВВ M2KO1РТ2/EL 3P\t2"} />
        <button type="button" className="btn btn-ink mt-2" disabled={busy || !text.trim()} onClick={() => void guard(() => load("Вставленный список", parseCsv(text)))}>Разобрать список</button>
      </div>
      <p role={message.error ? "alert" : "status"} className={`md:col-span-2 ${message.error ? "text-red" : ""}`}>{message.text}</p>
    </div>
  );
}
