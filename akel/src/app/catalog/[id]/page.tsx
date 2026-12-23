import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SkuActions } from "@/components/catalog/sku-actions";
import { Attr } from "@/components/ui/attr";
import { VerifiedMark } from "@/components/ui/status";
import { documents, getFamily, getSku, skus, sources } from "@/data";
import { DOC_TYPE_LABEL, SKU_KIND_LABEL, VERIFIED_HINT } from "@/domain/labels";
import type { AttributeValue } from "@/domain/schemas";
import { num } from "@/lib/format";
import { conflictLabels } from "@/lib/row-view";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => skus.map((s) => ({ id: s.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSku((await params).id);
  return s ? { title: `${s.sku}, ${s.name}` } : {};
}

function SourceLink({ id }: { id: string }) {
  const s = sources.get(id);
  return s ? <a href={s.url} className="link">{s.title}</a> : null;
}

function Rows({ title, attrs }: { title: string; attrs: AttributeValue[] }) {
  const list = attrs.filter((a) => a.status !== "not_applicable");
  if (!list.length) return null;
  return (
    <tbody>
      <tr className="group-row"><th colSpan={3} scope="rowgroup">{title}</th></tr>
      {list.map((a) => (
        <tr key={a.label} className={a.status === "conflict" ? "[&>*]:bg-red-soft" : ""}>
          <th scope="row" className="w-[34%] font-normal">{a.label}{a.condition && <span className="block text-2xs text-muted">{a.condition}</span>}</th>
          <td className="w-[33%]">
            <Attr a={a} />
            {a.note && <span className="block max-w-[52ch] text-2xs text-muted">{a.note}</span>}
          </td>
          <td className="text-2xs">
            {a.source_id ? <SourceLink id={a.source_id} /> : <span className="text-muted">в открытых документах нет</span>}
            {a.alternatives.map((x) => <span key={`${x.source_id}${x.where}`} className="block">{num(x.value)}{a.unit && ` ${a.unit}`}: {x.where}, <SourceLink id={x.source_id} /></span>)}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

export default async function SkuPage({ params }: Props) {
  const s = getSku((await params).id);
  if (!s) notFound();
  const family = getFamily(s.family);
  const docs = documents.filter((d) => d.families.includes(s.family));
  const warn = s.verified_status === "conflict" || s.verified_status === "needs_passport";
  return (
    <article>
      <nav aria-label="Путь" className="text-xs text-muted">
        <Link href="/catalog" className="link">Каталог</Link> / <Link href={`/catalog?family=${s.family}`} className="link">{family.name}</Link>
      </nav>
      <h1 className="mt-1 font-mono font-medium">{s.sku}</h1>
      <p className="text-base">{s.name}</p>
      <div className="mt-3 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          {warn && (
            <div className={`mb-3 ${s.verified_status === "conflict" ? "note-error" : "note"}`}>
              <VerifiedMark status={s.verified_status} about={conflictLabels(s)} />
              <p className="mt-1 max-w-[80ch]">{VERIFIED_HINT[s.verified_status]}</p>
            </div>
          )}
          <div className="grid-scroll max-h-none" tabIndex={0} role="region" aria-label="Параметры">
            <table className="grid-table min-w-[36rem]">
              <thead><tr><th scope="col">Параметр</th><th scope="col">Значение</th><th scope="col">Источник</th></tr></thead>
              <Rows title="Основные параметры" attrs={[s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting]} />
              {s.enclosure && <Rows title="Шкаф" attrs={Object.values(s.enclosure)} />}
              <Rows title="Остальные параметры" attrs={s.specs} />
            </table>
          </div>
        </div>
        <aside className="grid gap-5 print:hidden">
          <SkuActions id={s.id} sku={s.sku} name={s.name} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-line pt-3 text-xs">
            <dt className="text-muted">Производитель</dt><dd>{s.vendor}</dd>
            <dt className="text-muted">Вид кода</dt><dd>{SKU_KIND_LABEL[s.sku_kind]}</dd>
            {!warn && <><dt className="text-muted">Данные</dt><dd><VerifiedMark status={s.verified_status} /></dd></>}
            <dt className="text-muted">Запросы</dt><dd><a href={`mailto:${family.contact}`} className="link link-tap font-mono">{family.contact}</a></dd>
            <dt className="text-muted">Серия</dt><dd><a href={family.url} className="link">страница на ak-el.ru</a></dd>
          </dl>
          {s.order_notes.length > 0 && (
            <section className="border-t border-line pt-3">
              <h2>При заказе</h2>
              {s.order_notes.map((n) => <p key={n} className="mt-1.5">{n}</p>)}
            </section>
          )}
          <section className="border-t border-line pt-3">
            <h2>Документы серии</h2>
            {docs.length === 0 && <p className="mt-1">Документов в реестре нет. Запросите паспорт и каталог: <a className="link font-mono" href={`mailto:${family.contact}`}>{family.contact}</a>.</p>}
            <ul className="mt-1 text-xs">
              {docs.map((d) => (
                <li key={d.id} className="border-b border-line py-1.5 last:border-0">
                  <Link href={`/docs/${d.id}`} className="link">{d.title}</Link>
                  <span className="block text-muted">{DOC_TYPE_LABEL[d.type]}{d.revisions[0]?.rev && <>, ред. <span className="font-mono">{d.revisions[0].rev}</span></>}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </article>
  );
}
