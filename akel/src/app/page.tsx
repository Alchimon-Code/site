import Link from "next/link";
import { documents, families, skus } from "@/data";
import { NOT_LOADED } from "@/data/families";
import { CATEGORY_LABEL } from "@/domain/labels";
import type { Category, ProductFamily } from "@/domain/schemas";
import { Attr } from "@/components/ui/attr";
import { num } from "@/lib/format";

const counts = Map.groupBy(skus, (s) => s.family);
const groups = [...Map.groupBy(families, (f) => f.category)];

/** Каталоги, у которых на сайте производителя доступны две редакции: общий раздел отдаёт старую. */
const doubled = documents.filter((d) => d.type === "catalog" && d.revisions.length > 1 && d.revisions.every((r) => r.rev));

function FamilyRow({ f }: { f: ProductFamily }) {
  const n = counts.get(f.slug)?.length ?? 0;
  const doc = documents.find((d) => d.type === "catalog" && d.families.includes(f.slug));
  const range = f.facts[0];
  return (
    <tr>
      <th scope="row" className="pin font-normal">
        {n ? <Link href={`/catalog?family=${f.slug}`} className="link font-medium">{f.name}</Link> : <span className="font-medium">{f.name}</span>}
        <span className="block text-muted">{f.title}</span>
      </th>
      <td className="whitespace-nowrap">
        {range ? <Attr a={range} /> : f.max_current_a ? <span className="font-mono">до {f.max_current_a} А</span> : <span className="text-muted">—</span>}
      </td>
      <td className="font-mono whitespace-nowrap">{f.max_breaking_ka ? `до ${num(f.max_breaking_ka)} кА` : <span className="text-muted">—</span>}</td>
      <td className="font-mono">{n || <span className="font-sans text-muted">нет, см. каталог</span>}</td>
      <td className="whitespace-nowrap">
        {doc
          ? <Link href={`/docs/${doc.id}`} className="link">{doc.revisions[0]?.rev ? <>ред. <span className="font-mono">{doc.revisions[0].rev}</span></> : "без редакции"}</Link>
          : <a href={f.url} className="link">страница серии</a>}
      </td>
    </tr>
  );
}

export default function Home() {
  return (
    <>
      <h1>Серии оборудования АКЭЛ</h1>
      <p className="mt-1 max-w-[80ch] text-muted">
        Аппараты защиты и коммутации, шкафы для НКУ и автоматики, сухие трансформаторы. Предельные значения взяты со страниц серий,
        в карточках у каждого параметра указан источник.
      </p>
      <div className="mt-4 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid-scroll xl:max-h-none xl:overflow-visible" tabIndex={0} role="region" aria-label="Серии оборудования">
          <table className="grid-table min-w-[44rem]">
            <thead><tr><th className="pin" scope="col">Серия</th><th scope="col">Номинал</th><th scope="col">Отключающая способность</th><th scope="col">Позиций в базе</th><th scope="col">Каталог</th></tr></thead>
            {groups.map(([category, list]: [Category, ProductFamily[]]) => (
              <tbody key={category}>
                <tr className="group-row"><th colSpan={5} scope="rowgroup">{CATEGORY_LABEL[category]}</th></tr>
                {list.map((f) => <FamilyRow key={f.slug} f={f} />)}
              </tbody>
            ))}
          </table>
        </div>
        <aside className="grid gap-6 md:grid-cols-2 xl:grid-cols-1">
          <section>
            <h2>Спецификация из проекта</h2>
            <p className="mt-1">Загрузите CSV или XLSX либо вставьте список кодов. Для каждой строки будет видно, подобрана ли позиция и нужен ли лист отклонений.</p>
            <Link href="/rfq" className="btn btn-main mt-3">Открыть заявку</Link>
          </section>
          <section>
            <h2>Две редакции каталога</h2>
            <p className="mt-1">На сайте производителя доступны обе. Если проект выпущен по старой, сверьте параметры.</p>
            <table className="mt-2 w-full text-xs">
              <thead><tr className="text-left text-muted"><th scope="col" className="py-1 font-normal">Каталог</th><th scope="col" className="font-normal">Прежняя</th><th scope="col" className="font-normal">Новая</th></tr></thead>
              <tbody>
                {doubled.map((d) => (
                  <tr key={d.id} className="border-t border-line">
                    <th scope="row" className="py-1.5 pr-2 text-left align-baseline font-normal"><Link href={`/docs/${d.id}`} className="link">{d.title}</Link></th>
                    <td className="pr-2 align-baseline font-mono">{d.revisions[1]?.rev}</td>
                    <td className="align-baseline font-mono">{d.revisions[0]?.rev}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="md:col-span-2 xl:col-span-1">
            <h2>Есть у производителя, в базу не перенесено</h2>
            <ul className="mt-1 gap-x-6 text-xs md:columns-2 xl:columns-1">
              {NOT_LOADED.map((x) => <li key={x.url} className="py-0.5"><a href={x.url} className="link link-tap">{x.name}</a></li>)}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
