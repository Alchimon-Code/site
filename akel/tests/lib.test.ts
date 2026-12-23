import { unzipSync, strFromU8 } from "fflate";
import { readSheet } from "read-excel-file/node";
import { describe, expect, it } from "vitest";
import { getSku, skus } from "@/data";
import { normalizeCode, tailAfter } from "@/domain/normalize";
import { GET as exportCatalog } from "@/app/api/catalog/export/route";
import { buildArchive, resolveItems } from "@/lib/archive";
import { catalogHref } from "@/lib/catalog-params";
import { icuFloor, parseQuery, runQuery } from "@/lib/catalog-query";
import { compareSkus } from "@/lib/compare";
import { parseCsv, toCsv } from "@/lib/csv";
import { matchCode, searchSkus } from "@/lib/match";
import { applyMatch, EMPTY_DRAFT, makeLine, rematchPatch, revisionWarning, specRows } from "@/lib/rfq-draft";
import { detectMapping, parseQty, parseRev, readLines } from "@/lib/rfq-import";
import { NextRequest } from "next/server";

describe("коды", () => {
  it("кириллица и латиница равны", () => {
    expect(normalizeCode("ВАВ-С16-70")).toBe(normalizeCode("bab-c16 70"));
  });
  it("хвост берётся из исходной записи", () => {
    expect(tailAfter("ВАВ-С16-70ВГ~ВВ M2", "BABC1670")).toBe("ВГ~ВВ M2");
  });
});

describe("подбор", () => {
  it("артикул", () => expect(matchCode("300053")).toMatchObject({ kind: "exact", brief: { sku: "300053" } }));
  it("полный заказной код раскладывается на блок и непроверенный остаток", () => {
    expect(matchCode("ВАВ-С16-70ВГ~ВВ M2KO1РТ2/EL 3P")).toMatchObject({ kind: "block", brief: { sku: "BAB-C16-70" }, tail: "ВГ~ВВ M2KO1РТ2/EL 3P" });
    expect(matchCode("ВА57ТД160-50НР1603СТ")).toMatchObject({ kind: "block", brief: { sku: "ВА57ТД160-50" } });
  });
  it("лишняя цифра — другой артикул, а не похожий", () => {
    expect(matchCode("3000531").kind).toBe("none");
    expect(matchCode("BAB-C16-700").kind).toBe("none");
  });
  it("артикул внутри наименования", () => expect(matchCode("644501 TG206W Шкаф настенный")).toMatchObject({ kind: "exact", brief: { sku: "644501" } }));
  it("АВМ ведёт к программе замены и требует листа отклонений", () => {
    const m = matchCode("АВМ-10НВ");
    expect(m).toMatchObject({ kind: "cross", cross: { status: "functional", to_code: "АВ(2)М-10НВ/СВ" } });
    expect(applyMatch({ name: "" }, m)).toMatchObject({ coverage: "needs_deviation", match: null });
    expect(matchCode("АВМ-10Н")).toMatchObject({ cross: { to_code: "АВ(2)М-10Н/С" } });
  });
  it("чужой код не подменяется похожим", () => expect(matchCode("A9F79116").kind).toBe("none"));
  it("пустая строка", () => expect(matchCode("  ")).toEqual({ kind: "none", suggestions: [] }));
  it("поиск ставит точное совпадение первым", () => expect(searchSkus("TG206W")[0]?.sku).toBe("644501"));
});

describe("фильтры", () => {
  it("URL → запрос → URL без потерь", () => {
    const url = "/catalog?q=mcb&cat=mcb&poles=1P&poles=3P&in_min=10&in_max=16&sort=in&dir=desc";
    const p = new URL(url, "http://x").searchParams;
    expect(catalogHref(parseQuery(Object.fromEntries([...new Set(p.keys())].map((k) => [k, p.getAll(k)]))))).toBe(url);
  });
  it("мусор в URL не ломает разбор", () => {
    expect(parseQuery({ cat: "x", in_min: "abc", page: "-3", sort: "drop" })).toMatchObject({ facets: { cat: [] }, inMin: null, page: 1, sort: null });
  });
  it("ряд номиналов ВА57 участвует в фильтре по току", () => {
    const { rows } = runQuery(parseQuery({ family: "va57", in_min: "63", in_max: "63" }));
    expect(rows.map((r) => r.sku)).toContain("ВА57ТД100-50");
  });
  it("спорная Icu не проходит по большему значению", () => {
    const { rows } = runQuery(parseQuery({ family: "vav-c", icu_min: "100" }));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => icuFloor(r)! >= 100)).toBe(true);
    expect(rows.map((r) => r.sku)).not.toContain("BAB-C40-100");
  });
  it("счётчик фасета равен числу строк после выбора", () => {
    const base = runQuery(parseQuery({ cat: "mcb" }));
    for (const o of base.facets.poles) expect(runQuery(parseQuery({ cat: "mcb", poles: o.value })).rows.length).toBe(o.count);
  });
  it("страница за пределами списка сводится к последней", () => expect(runQuery(parseQuery({ page: "999" })).pageRows.length).toBeGreaterThan(0));
});

describe("сравнение", () => {
  const row = (ids: string[], label: string) => compareSkus(ids.map((id) => getSku(id)!)).flatMap((g) => g.rows).find((r) => r.label === label);
  it("разные токи различаются, одинаковые полюса совпадают", () => {
    expect(row(["300053", "300065"], "Номинальный ток In")?.state).toBe("diff");
    expect(row(["300053", "300065"], "Число полюсов")?.state).toBe("same");
  });
  it("нехватка данных не выдаётся за совпадение", () => {
    const va = skus.find((s) => s.family === "va57")!.id;
    expect(row([va, "bab-c16-70"], "Степень защиты")?.state).toBe("unknown");
  });
});

describe("CSV", () => {
  it("кавычки, переводы строк и разделитель", () => {
    expect(parseCsv('Код;Имя\r\n"a;b";"x ""y""\nz"\r\n')).toEqual([["Код", "Имя"], ["a;b", 'x "y"\nz']]);
    expect(parseCsv("300053\t10\n300054\t5")).toEqual([["300053", "10"], ["300054", "5"]]);
  });
  it("формулы обезврежены, дробь с запятой", () => {
    expect(toCsv([["=1+1", 4.5]])).toBe("\uFEFF'=1+1;4,5\r\n");
  });
});

describe("импорт спецификации", () => {
  it("форма ГОСТ 21.110 с шапкой, номерами граф и разделами", () => {
    const rows = [
      ["Проект 12-34", "", "", "", "", "", ""],
      ["Поз.", "Наименование и техническая характеристика", "Тип, марка, обозначение документа", "Код продукции", "Поставщик", "Ед. измерения", "Кол."],
      ["1", "2", "3", "4", "5", "6", "7"],
      ["", "Основное оборудование", "", "", "", "", ""],
      ["1", "Выключатель", "300053", "", "АКЭЛ", "шт.", "12"],
      ["", "ЗИП на 2 года", "", "", "", "", ""],
      ["2", "Выключатель", "300065", "", "АКЭЛ", "шт.", "по месту"],
    ];
    const { mapping, headerRow } = detectMapping(rows);
    expect([headerRow, mapping.requested, mapping.qty, mapping.unit]).toEqual([1, 2, 6, 5]);
    const r = readLines(rows, mapping, headerRow);
    expect(r.lines.map((l) => [l.requested, l.qty, l.group])).toEqual([["300053", 12, "main"], ["300065", 1, "spares_2y"]]);
    expect(r.headings).toBe(2);
    expect(r.warnings[0]).toContain("7");
    expect(r.lines[1]?.note).toContain("по месту");
  });
  it("список без заголовков: код и количество", () => {
    const rows = parseCsv("300053\t10\nАВМ-10Н\t2");
    const d = detectMapping(rows);
    expect(readLines(rows, d.mapping, d.headerRow).lines.map((l) => l.qty)).toEqual([10, 2]);
  });
  it("количество и редакция", () => {
    expect([parseQty("1 000"), parseQty("2,5 м"), parseQty("0"), parseQty("-3"), parseQty("2x3")]).toEqual([1000, 2.5, null, null, null]);
    expect([parseRev("04.2026"), parseRev("4.2026"), parseRev("2026-04"), parseRev("13.2026"), parseRev("апрель")]).toEqual(["2026-04", "2026-04", "2026-04", null, null]);
  });
  it("собственный экспорт читается обратно", () => {
    const line = makeLine({ requested: "300053", name: "Ввод", qty: 3, group: "spares_commissioning", project_rev: "2026-04" }, matchCode("300053"));
    const rows = parseCsv(toCsv(specRows({ ...EMPTY_DRAFT, lines: [line] })));
    const d = detectMapping(rows);
    expect(readLines(rows, d.mapping, d.headerRow).lines[0]).toMatchObject({ requested: "300053", name: "Ввод", qty: 3, group: "spares_commissioning", project_rev: "2026-04" });
  });
});

describe("повторный подбор", () => {
  const line = makeLine({ requested: "300053", name: "", qty: 1 }, matchCode("300053"));
  it("автоматическое наименование меняется вместе с кодом", () => {
    expect(rematchPatch(line, matchCode("300065")).name).toBe(getSku("300065")!.name);
  });
  it("введённые наименование и отклонения не затираются", () => {
    const own = { ...line, name: "QF1", deviation: "Согласовано с заказчиком" };
    const patch = rematchPatch(own, matchCode("АВМ-10Н"));
    expect(patch).not.toHaveProperty("name");
    expect(patch).not.toHaveProperty("deviation");
    expect(patch.coverage).toBe("needs_deviation");
  });
});

describe("редакция проекта", () => {
  const line = (rev: string | null) => makeLine({ requested: "ВАВ-С16-70", name: "", qty: 1, project_rev: rev }, matchCode("ВАВ-С16-70"));
  it("старая редакция предупреждает, действующая и незаданная — нет", () => {
    expect(revisionWarning(line("2026-04"))).toContain("действует 12.2026");
    expect(revisionWarning(line("2026-12"))).toBeNull();
    expect(revisionWarning(line(null))).toBeNull();
  });
});

describe("архив документов", () => {
  const items = resolveItems(["cat-vav-c@12.2026", "cat-kub@11.2026", "http://evil@", "cat-comfort@11.2026"]);
  it("посторонние ключи отброшены", () => expect(items.length).toBe(3));
  it("доступные файлы с суммой, недоступный — с причиной в манифесте", async () => {
    const fake = (async (url: string | URL | Request) =>
      String(url).includes("KUB") ? new Response("no", { status: 404 })
        : String(url).includes("COMFORT") ? new Response("<html>", { headers: { "content-type": "text/html" } })
          : new Response("abc")) as typeof fetch;
    const { zip } = await buildArchive(items, fake);
    const files = unzipSync(zip!);
    const manifest = JSON.parse(strFromU8(files["manifest.json"]!)) as { files: { path: string | null; sha256: string | null; problem: string | null }[] };
    expect(Object.keys(files)).toContain("catalog/cat-vav-c/ВАВ-С_12.2026.pdf");
    expect(manifest.files[0]?.sha256).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(manifest.files[1]?.problem).toContain("404");
    expect(manifest.files[2]?.path).toBeNull();
  });
  it("ни одного файла — архива нет", async () => {
    const { zip } = await buildArchive(items, (() => Promise.reject(new Error("offline"))) as typeof fetch);
    expect(zip).toBeNull();
  });
});

describe("выгрузка каталога", () => {
  it("XLSX содержит весь результат фильтра", async () => {
    const res = await exportCatalog(new NextRequest("http://x/api/catalog/export?family=kub&format=xlsx"));
    const rows = await readSheet(Buffer.from(await res.arrayBuffer()));
    expect(rows.length).toBe(runQuery(parseQuery({ family: "kub" })).rows.length + 1);
    expect(rows[1]?.[0]).toMatch(/^K[KM]/);
  });
  it("неизвестный формат — 400", async () => {
    expect((await exportCatalog(new NextRequest("http://x/api/catalog/export?format=pdf"))).status).toBe(400);
  });
});
