import type { Metadata } from "next";
import Link from "next/link";
import { DocsView } from "@/components/docs/docs-view";
import { documents, families, getFamily } from "@/data";
import type { RawParams } from "@/lib/catalog-query";

export const metadata: Metadata = { title: "Документы" };

export default async function DocsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams;
  const family = families.find((f) => f.slug === [params.family].flat()[0]);
  const list = family ? documents.filter((d) => d.families.includes(family.slug)) : documents;
  const known = new Set(documents.map((d) => d.id));
  const preselected = [params.sel ?? []].flat().filter((id) => known.has(id));
  const withDocs = families.filter((f) => documents.some((d) => d.families.includes(f.slug)));
  return (
    <div className="shell py-8 lg:py-10">
      <h1>Документы</h1>
      <p className="mt-2 max-w-[75ch] text-muted">
        Файлы хранятся на сайте производителя. Контрольная сумма SHA-256 вычисляется при сборке архива и попадает в манифест.
        Дата редакции и срок действия взяты из имён файлов.
      </p>
      <form action="/docs" className="mt-6 flex flex-wrap items-end gap-2 print:hidden">
        <div className="w-full sm:w-72">
          <label htmlFor="family" className="label">Серия</label>
          <select id="family" name="family" defaultValue={family?.slug ?? ""} key={family?.slug ?? ""} className="field">
            <option value="">Все серии</option>
            {withDocs.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}
          </select>
        </div>
        <button className="btn">Показать</button>
        {family && <Link className="btn-text inline-flex items-center" href="/docs">Все документы</Link>}
      </form>
      <DocsView
        key={`${family?.slug}|${preselected.join()}`}
        documents={list} preselected={preselected} contact={family?.contact ?? "ak-el@ak-el.ru"} today={new Date().toISOString().slice(0, 10)}
        familyNames={Object.fromEntries(list.flatMap((d) => d.families).map((s) => [s, getFamily(s).name]))}
      />
    </div>
  );
}
