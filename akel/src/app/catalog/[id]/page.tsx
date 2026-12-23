import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SkuActions } from "@/components/catalog/sku-actions";
import { Attr } from "@/components/ui/attr";
import { Icon } from "@/components/ui/icon";
import { ProductPhoto } from "@/components/ui/product-photo";
import { VerifiedMark } from "@/components/ui/status";
import { documents, getFamily, getSku, skus, sources } from "@/data";
import { PHOTOS } from "@/data/photos";
import { DOC_TYPE_LABEL, SKU_KIND_LABEL, VERIFIED_HINT } from "@/domain/labels";
import type { AttributeValue, Sku } from "@/domain/schemas";
import { num } from "@/lib/format";
import { conflictLabels } from "@/lib/row-view";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => skus.map((s) => ({ id: s.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSku((await params).id);
  return s ? { title: `${s.sku}, ${s.name}` } : {};
}

function SourceLink({ id, inText = false }: { id: string; inText?: boolean }) {
  const s = sources.get(id);
  return s ? <a href={s.url} className={inText ? "link font-normal" : "link-quiet"}>{s.title}</a> : null;
}

function Rows({ title, attrs }: { title: string; attrs: AttributeValue[] }) {
  const list = attrs.filter((a) => a.status !== "not_applicable");
  if (!list.length) return null;
  return (
    <tbody>
      <tr className="group-row"><th colSpan={3} scope="rowgroup">{title}</th></tr>
      {list.map((a) => (
        <tr key={a.label} className={a.status === "conflict" ? "[&>*]:bg-amber-soft" : ""}>
          <th scope="row" className="w-[34%] font-normal">{a.label}{a.condition && <span className="block text-xs text-muted">{a.condition}</span>}</th>
          <td className="w-[33%] font-medium">
            <Attr a={a} />
            {a.note && <span className="block max-w-[52ch] text-xs font-normal text-muted">{a.note}</span>}
          </td>
          <td className="text-xs">
            {a.source_id ? <SourceLink id={a.source_id} /> : <span className="text-muted">в открытых документах нет</span>}
            {a.alternatives.map((x) => <span key={`${x.source_id}${x.where}`} className="block">{num(x.value)}{a.unit && ` ${a.unit}`}: {x.where}, <SourceLink id={x.source_id} inText /></span>)}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

/** Четыре главных числа для шапки. Длинные тексты и пробелы в данных остаются таблице. */
const keyFacts = (s: Sku): AttributeValue[] =>
  [s.rated_current_a, s.breaking_capacity_ka, s.poles, ...(s.enclosure ? [s.enclosure.height_mm, s.enclosure.width_mm, s.enclosure.depth_mm] : []), s.ip_rating, s.curve_or_type, ...s.specs]
    .filter((a) => a.value !== null && a.status !== "not_applicable" && String(a.value).length <= 11).slice(0, 4);

export default async function SkuPage({ params }: Props) {
  const s = getSku((await params).id);
  if (!s) notFound();
  const family = getFamily(s.family);
  const docs = documents.filter((d) => d.families.includes(s.family));
  const photo = PHOTOS[s.family];
  const warn = s.verified_status === "conflict" || s.verified_status === "needs_passport";
  return (
    <article className="shell py-6 lg:py-8">
      <nav aria-label="Путь" className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <Link href="/catalog" className="link-tap transition-colors hover:text-accent">Каталог</Link><span aria-hidden>/</span><Link href={`/catalog?family=${s.family}`} className="link-tap transition-colors hover:text-accent">{family.name}</Link>
      </nav>

      <div className={`mt-4 grid gap-x-12 gap-y-8 ${photo ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : ""}`}>
        {photo && (
          <figure className="surface flex flex-col p-6 print:hidden">
            <div className="flex h-60 flex-auto items-center justify-center lg:h-80"><ProductPhoto slug={s.family} name={family.name} alt={`Серия ${family.name}`} eager className="h-full w-auto" /></div>
            <figcaption className="mt-4 text-xs text-muted">Фото серии {family.name}, исполнение может отличаться. <a href={photo.page} className="link font-normal">Источник</a></figcaption>
          </figure>
        )}
        <div>
          <h1 className="font-mono break-words">{s.sku}</h1>
          <p className="mt-2 text-lg text-muted">{s.name}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {keyFacts(s).map((a) => (
              <div key={a.label} className="flex flex-col border-t border-line-strong pt-2">
                <dt className="text-xs text-muted">{a.label}</dt>
                <dd className="mt-auto pt-1 text-2xl font-semibold tracking-tight"><Attr a={a} plain /></dd>
              </div>
            ))}
          </dl>
          <div className={`mt-6 ${warn ? (s.verified_status === "conflict" ? "note" : "surface px-4 py-3 text-sm") : ""}`}>
            <VerifiedMark status={s.verified_status} about={conflictLabels(s)} />
            <p className={`max-w-[80ch] text-sm ${warn ? "mt-2" : "mt-1 text-muted"}`}>{VERIFIED_HINT[s.verified_status]}</p>
          </div>
          <div className="mt-6 print:hidden"><SkuActions id={s.id} sku={s.sku} name={s.name} /></div>
          <p className="mt-2 text-sm text-muted print:hidden">Вопросы по серии: <a href={`mailto:${family.contact}`} className="link link-tap text-ink">{family.contact}</a></p>
        </div>
      </div>

      <div className="mt-12 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-labelledby="specs" className="min-w-0">
          <h2 id="specs" className="text-2xl">Параметры</h2>
          <div className="grid-scroll grid-flow mt-3 max-h-none" tabIndex={0} role="region" aria-label="Таблица параметров">
            <table className="grid-table min-w-[36rem]">
              <thead><tr><th scope="col">Параметр</th><th scope="col">Значение</th><th scope="col">Источник</th></tr></thead>
              <Rows title="Основные" attrs={[s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting]} />
              {s.enclosure && <Rows title="Шкаф" attrs={Object.values(s.enclosure)} />}
              <Rows title="Остальные" attrs={s.specs} />
            </table>
          </div>
        </section>
        <aside className="grid gap-8 lg:sticky lg:top-24 print:hidden">
          <section>
            <h2>Документы</h2>
            {docs.length === 0 && <p className="mt-2 text-sm text-muted">В реестре документов нет. Запросите паспорт и каталог по адресу выше.</p>}
            <ul className="mt-2 text-sm">
              {docs.map((d) => (
                <li key={d.id} className="border-b border-line last:border-0">
                  <Link href={`/docs/${d.id}`} className="group flex items-start gap-3 py-3">
                    <Icon name="file" className="mt-0.5 size-5 text-muted" />
                    <span><span className="font-medium transition-colors group-hover:text-accent">{d.title}</span><span className="block text-xs text-muted">{DOC_TYPE_LABEL[d.type]}{d.revisions[0]?.rev && `, редакция ${d.revisions[0].rev}`}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {s.order_notes.length > 0 && (
            <section>
              <h2>При заказе</h2>
              {s.order_notes.map((n) => <p key={n} className="mt-2 text-sm">{n}</p>)}
            </section>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">Производитель</dt><dd>{s.vendor}</dd>
            <dt className="text-muted">Вид кода</dt><dd>{SKU_KIND_LABEL[s.sku_kind]}</dd>
            <dt className="text-muted">Серия</dt><dd><a href={family.url} className="link">на ak-el.ru</a></dd>
          </dl>
        </aside>
      </div>
    </article>
  );
}
