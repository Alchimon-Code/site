import writeXlsxFile from "write-excel-file/node";
import { toCsv, type Cell } from "./csv";
import { toSheet } from "./table-export";

/** CSV или XLSX одной таблицей. */
export async function tableResponse(rows: Cell[][], format: string | null, name: string, widths: number[]): Promise<Response> {
  const attachment = (ext: string) => ({ "content-disposition": `attachment; filename="${name}.${ext}"` });
  if (format === "csv") return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", ...attachment("csv") } });
  if (format !== "xlsx") return Response.json({ error: "Поддерживаются форматы csv и xlsx." }, { status: 400 });
  const body = await writeXlsxFile(toSheet(rows), { columns: widths.map((width) => ({ width })), stickyRowsCount: 1 }).toArrayBuffer();
  return new Response(body, { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ...attachment("xlsx") } });
}
