import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";
import { parseQuery, runQuery, type RawParams } from "@/lib/catalog-query";
import { toRowView } from "@/lib/row-view";

export const metadata: Metadata = { title: "Каталог" };

export default async function CatalogPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const query = parseQuery(await searchParams);
  const { rows, facets, page, pages, pageRows } = runQuery(query);
  return <CatalogView query={{ ...query, page }} facets={facets} total={rows.length} pages={pages} rows={pageRows.map(toRowView)} />;
}
