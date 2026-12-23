export type Cell = string | number | null;

/** Текст, который Excel примет за формулу, получает апостроф: коды приходят из чужих файлов. */
const safe = (v: Cell): string => {
  if (v === null) return "";
  if (typeof v === "number") return String(v).replace(".", ",");
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
};

const quote = (s: string) => (/[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/** CSV для русской локали Excel: BOM, точка с запятой, десятичная запятая. */
export const toCsv = (rows: Cell[][]): string => `\uFEFF${rows.map((r) => r.map((c) => quote(safe(c))).join(";")).join("\r\n")}\r\n`;

/** Разделитель — самый частый из трёх в первой строке вне кавычек. */
function detectDelimiter(text: string): string {
  const counts = new Map([[";", 0], ["\t", 0], [",", 0]]);
  let quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === "\n") break;
    else if (!quoted && counts.has(ch)) counts.set(ch, counts.get(ch)! + 1);
  }
  // При равенстве побеждает «;»: запятая чаще встречается внутри наименования.
  return [...counts].reduce((best, c) => (c[1] > best[1] ? c : best))[0];
}

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => { row.push(cell.trim()); cell = ""; };
  const endRow = () => { endCell(); if (row.some(Boolean)) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (ch === '"' && cell.trim() === "") { quoted = true; cell = ""; }
    else if (ch === delimiter) endCell();
    else if (ch === "\n") endRow();
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) endRow();
  return rows;
}

/** Старые выгрузки 1С и Excel приходят в windows-1251. */
export function decodeText(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1251").decode(bytes);
  }
}
