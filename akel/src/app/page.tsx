import Link from "next/link";
import { QuickSearch } from "@/components/quick-search";
import { Attr } from "@/components/ui/attr";
import { Icon } from "@/components/ui/icon";
import { ProductPhoto, Thumb } from "@/components/ui/product-photo";
import { CoverageMark } from "@/components/ui/status";
import { documents, families, getSku, skus } from "@/data";
import { NOT_LOADED } from "@/data/families";
import { CATEGORY_LABEL } from "@/domain/labels";
import type { Category, ProductFamily } from "@/domain/schemas";
import { num, plural } from "@/lib/format";
import { matchCode } from "@/lib/match";
import { applyMatch } from "@/lib/rfq-draft";

const counts = Map.groupBy(skus, (s) => s.family);
const groups = [...Map.groupBy(families, (f) => f.category)];

/** Каталоги, у которых на сайте производителя доступны две редакции: общий раздел отдаёт старую. */
const doubled = documents.filter((d) => d.type === "catalog" && d.revisions.length > 1 && d.revisions.every((r) => r.rev));

/** Аппарат на первом экране: снимок именно этого типоразмера, значения берутся из базы. */
const LEAD = getSku("bab-c16-70")!;

/** Плитки групп: какая серия на снимке и сколько места занимает плитка. */
const TILES: { cat: Category; photo?: string; wide?: boolean }[] = [
  { cat: "acb", photo: "vav-p", wide: true }, { cat: "mccb", photo: "va57-aksol-nr" }, { cat: "mcb", photo: "mcb-nhl" },
  { cat: "transformer", photo: "akelcast-ls" }, { cat: "meter", photo: "mac-akel" }, { cat: "enclosure", photo: "akset", wide: true },
  { cat: "switch", photo: "vn-is-aksol" }, { cat: "ups", photo: "ups-1ph" }, { cat: "rcd" }, { cat: "accessory" },
];

/** У этих групп снимок маленький или его нет, поэтому плитка ниже. */
const SMALL = new Set<Category>(["switch", "ups", "rcd", "accessory"]);

/** Настоящий результат подбора по трём кодам, а не нарисованный пример. */
const SAMPLE = ["ВАВ-С16-70", "АВМ-10НВ", "A9F79116"].map((code) => {
  const m = matchCode(code);
  const { coverage, match } = applyMatch({ name: "" }, m);
  return { code, coverage, found: match?.name ?? (m.kind === "cross" ? m.cross.to_code : "в базе нет") };
});

const positions = (n: number) => `${n} ${plural(n, "позиция", "позиции", "позиций")}`;

function Tile({ cat, photo, wide }: (typeof TILES)[number]) {
  const list = families.filter((f) => f.category === cat);
  const n = skus.filter((s) => s.category === cat).length;
  const amps = Math.max(0, ...list.map((f) => f.max_current_a ?? 0));
  return (
    <li className={wide ? "col-span-2" : ""}>
      <Link href={n ? `/catalog?cat=${cat}` : `#${cat}`} className={`group surface relative flex h-full flex-col overflow-hidden p-4 transition-colors hover:bg-plate sm:p-5 ${!photo || SMALL.has(cat) ? "min-h-32 sm:min-h-44" : wide ? "min-h-60 sm:min-h-72" : "min-h-52 sm:min-h-72"}`}>
        <span className="relative z-10 max-w-56 text-base leading-snug font-semibold hyphens-auto sm:text-lg">{CATEGORY_LABEL[cat]}</span>
        <span className="relative z-10 mt-1 text-xs text-muted">{amps > 0 && `до ${amps} А, `}{n ? positions(n) : "каталог производителя"}</span>
        {photo && (
          <span className={`flex items-end justify-end ${wide ? "absolute right-4 bottom-4 h-40 w-[70%] sm:right-6 sm:bottom-6 sm:h-60" : SMALL.has(cat) ? "mt-auto h-20 pt-2 sm:h-24" : "mt-auto h-28 pt-3 sm:h-44"}`}>
            <ProductPhoto slug={photo} name="" className="h-full w-auto object-right-bottom" />
          </span>
        )}
      </Link>
    </li>
  );
}

function FamilyRow({ f }: { f: ProductFamily }) {
  const n = counts.get(f.slug)?.length ?? 0;
  const doc = documents.find((d) => d.type === "catalog" && d.families.includes(f.slug));
  const range = f.facts[0];
  return (
    <tr>
      <th scope="row" className="pin font-normal">
        <span className="flex items-center gap-3 sm:gap-4">
          <Thumb slug={f.slug} name={f.name} className="size-12 sm:size-14" />
          <span>
            {n ? <Link href={`/catalog?family=${f.slug}`} className="text-base font-semibold hover:text-accent">{f.name}</Link> : <span className="text-base font-semibold">{f.name}</span>}
            <span className="block max-w-44 text-xs text-muted sm:max-w-none">{f.title}</span>
          </span>
        </span>
      </th>
      <td className="align-middle! whitespace-nowrap">
        {range ? <Attr a={range} /> : f.max_current_a ? <span className="font-mono">до {f.max_current_a} А</span> : <span className="text-muted">—</span>}
      </td>
      <td className="align-middle! font-mono whitespace-nowrap">{f.max_breaking_ka ? `до ${num(f.max_breaking_ka)} кА` : <span className="text-muted">—</span>}</td>
      <td className="align-middle! whitespace-nowrap">{n ? <span className="font-mono">{n}</span> : <span className="text-muted">только каталог</span>}</td>
      <td className="align-middle! whitespace-nowrap">
        {doc
          ? <Link href={`/docs/${doc.id}`} className="font-medium transition-colors hover:text-accent">{doc.revisions[0]?.rev ? `Каталог ${doc.revisions[0].rev}` : "Каталог"}</Link>
          : <a href={f.url} className="link-tap gap-1 font-medium transition-colors hover:text-accent">Страница серии<Icon name="external" className="size-3.5 text-muted" /></a>}
      </td>
    </tr>
  );
}

export default function Home() {
  return (
    <>
      <section className="bg-panel">
        <div className="shell grid items-center gap-x-10 gap-y-8 py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:py-14">
          <div>
            <h1 className="text-[clamp(1.7rem,9.2vw,2.25rem)] sm:text-5xl xl:text-6xl">Выключатели, шкафы и&nbsp;трансформаторы АКЭЛ</h1>
            <p className="mt-5 max-w-[52ch] text-lg text-muted">{positions(skus.length)} с параметрами из каталогов. У каждого значения указан источник, а расхождения между документами видны сразу.</p>
            <div className="mt-7"><QuickSearch large id="main-search" /></div>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-muted">
              Например:
              {["ВАВ-С16-70", "300053", "TwinSet"].map((q) => <Link key={q} href={`/catalog?q=${encodeURIComponent(q)}`} className="link link-tap text-ink">{q}</Link>)}
            </p>
          </div>
          <Link href={`/catalog/${LEAD.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:gap-8">
            <span className="flex h-64 justify-center sm:h-80 lg:h-[25rem]"><ProductPhoto slug="vav-c" name="ВАВ-С" alt="Воздушный выключатель ВАВ-С 1600AF, 70 кА" eager className="h-full w-auto max-w-full" /></span>
            <span className="grid min-w-32 gap-4 sm:min-w-40">
              <span className="font-mono text-lg font-semibold transition-colors group-hover:text-accent">{LEAD.sku}</span>
              {[["Номинальный ток", LEAD.rated_current_a], ["Icu при 415 В", LEAD.breaking_capacity_ka], ["Защита", LEAD.ip_rating]].map(([label, a]) => (
                typeof a === "object" && <span key={String(label)} className="border-t border-line-strong pt-2"><span className="block text-xs text-muted">{String(label)}</span><span className="text-2xl font-semibold tracking-tight sm:text-3xl"><Attr a={a} plain /></span></span>
              ))}
            </span>
          </Link>
        </div>
      </section>

      <section className="shell pt-12" aria-labelledby="groups">
        <h2 id="groups" className="text-2xl sm:text-3xl">Каталог</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{TILES.map((t) => <Tile key={t.cat} {...t} />)}</ul>
      </section>

      <section className="shell pt-16" aria-labelledby="series">
        <h2 id="series" className="text-2xl sm:text-3xl">Все серии</h2>
        <div className="grid-scroll grid-flow mt-4" tabIndex={0} role="region" aria-label="Серии оборудования">
          <table className="grid-table min-w-[48rem]">
            <thead><tr><th className="pin" scope="col">Серия</th><th scope="col">Номинал</th><th scope="col">Отключающая способность</th><th scope="col">Позиций в базе</th><th scope="col">Документ</th></tr></thead>
            {groups.map(([category, list]: [Category, ProductFamily[]]) => (
              <tbody key={category} id={category} className="scroll-mt-24">
                <tr className="group-row"><th colSpan={5} scope="rowgroup">{CATEGORY_LABEL[category]}</th></tr>
                {list.map((f) => <FamilyRow key={f.slug} f={f} />)}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <section className="shell pt-16" aria-labelledby="spec">
        <div className="on-dark grid gap-x-12 gap-y-8 rounded-lg bg-graphite p-6 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center">
          <div>
            <h2 id="spec" className="text-2xl sm:text-3xl">Проверьте спецификацию проекта</h2>
            <p className="mt-3 max-w-[48ch] text-white/75">Загрузите CSV или XLSX либо вставьте список кодов. По каждой строке будет видно, подобрана ли позиция и нужен ли лист отклонений.</p>
            <Link href="/rfq" className="btn btn-main mt-6 min-h-12 px-5 text-base"><Icon name="upload" />Открыть заявку</Link>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-md bg-white/12" aria-label="Пример подбора">
            {SAMPLE.map((s) => (
              <li key={s.code} className="grid gap-x-4 gap-y-1.5 bg-[#272d33] px-4 py-3.5 sm:grid-cols-[8.5rem_1fr_auto] sm:items-center">
                <span className="font-mono font-semibold">{s.code}</span>
                <span className="text-sm text-white/75">{s.found}</span>
                <span><CoverageMark status={s.coverage} /></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="shell grid gap-12 pt-16 lg:grid-cols-2">
        <section aria-labelledby="revs">
          <h2 id="revs">Две редакции каталога</h2>
          <p className="mt-2 max-w-[60ch] text-muted">На сайте производителя доступны обе. Если проект выпущен по старой, сверьте параметры.</p>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-2 font-medium">Каталог</th><th scope="col" className="font-medium">Прежняя</th><th scope="col" className="font-medium">Новая</th></tr></thead>
            <tbody>
              {doubled.map((d) => (
                <tr key={d.id} className="border-t border-line">
                  <th scope="row" className="py-2.5 pr-2 text-left align-baseline font-normal"><Link href={`/docs/${d.id}`} className="font-medium transition-colors hover:text-accent">{d.title}</Link></th>
                  <td className="pr-2 align-baseline font-mono text-muted">{d.revisions[1]?.rev}</td>
                  <td className="align-baseline font-mono">{d.revisions[0]?.rev}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-labelledby="rest">
          <h2 id="rest">Пока только на ak-el.ru</h2>
          <p className="mt-2 max-w-[60ch] text-muted">Эти направления у производителя есть, но их параметры в базу не перенесены.</p>
          <ul className="mt-4 grid gap-x-8 text-sm sm:grid-cols-2">
            {NOT_LOADED.map((x) => <li key={x.url} className="border-t border-line"><a href={x.url} className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:text-accent">{x.name}<Icon name="external" className="size-4 text-muted" /></a></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
