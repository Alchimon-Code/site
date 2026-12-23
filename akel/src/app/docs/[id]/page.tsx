import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Thumb } from "@/components/ui/product-photo";
import { DocViewer } from "@/components/docs/doc-viewer";
import { documents, getDocument, getFamily } from "@/data";
import { PHOTOS } from "@/data/photos";
import { DOC_TYPE_LABEL } from "@/domain/labels";
import { revisionKey } from "@/lib/docs";
import { dateText, monthText } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => documents.map((d) => ({ id: d.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDocument((await params).id);
  return d ? { title: d.title } : {};
}

export default async function DocPage({ params }: Props) {
  const d = getDocument((await params).id);
  if (!d) notFound();
  const current = d.revisions[0]!;
  return (
    <div className="shell py-6 lg:py-8">
      <nav aria-label="Путь" className="text-sm text-muted"><Link href="/docs" className="link-tap transition-colors hover:text-accent">Документы</Link> / {DOC_TYPE_LABEL[d.type]}</nav>
      <div className="mt-3 flex items-center gap-4">
        {d.families.length === 1 && PHOTOS[d.families[0]!] && <Thumb slug={d.families[0]!} name="" className="size-16 sm:size-20" />}
        <h1>{d.title}</h1>
      </div>
      {d.revisions.length > 1 && <p className="note mt-5">На сайте производителя доступно несколько редакций этого документа. Действующей считается {current.rev}. Список изменений между редакциями не опубликован.</p>}
      <div className="mt-8 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <div className="grid gap-7 text-sm">
          {d.revisions.map((r, i) => (
            <section key={revisionKey(d, r)}>
              <h2>{r.rev ? <>Редакция <span className="font-mono">{r.rev}</span></> : "Редакция не указана"}{i > 0 && ", прежняя"}</h2>
              <dl className="mt-3 grid grid-cols-[8.5rem_1fr] gap-x-3 gap-y-2">
                <dt className="text-muted">Дата редакции</dt><dd>{r.effective_date ? monthText(r.effective_date) : "в файле не указана"}</dd>
                {(r.valid_until || d.type === "certificate") && <><dt className="text-muted">Действует до</dt><dd className="font-mono">{r.valid_until ? dateText(r.valid_until) : <span className="font-sans">смотрите в документе</span>}</dd></>}
                <dt className="text-muted">Формат</dt><dd className="font-mono">{r.file_format}</dd>
                <dt className="text-muted">Файл</dt><dd><a className="link break-all" href={r.url}>{r.file_name}</a></dd>
                <dt className="text-muted">SHA-256</dt><dd className="font-mono break-all">{r.sha256 ?? <span className="font-sans">вычисляется при сборке архива</span>}</dd>
                <dt className="text-muted">Где опубликован</dt><dd>{r.linked_from}</dd>
                {r.note && <><dt className="text-muted">Примечание</dt><dd>{r.note}</dd></>}
              </dl>
            </section>
          ))}
          <section className="border-t border-line pt-6">
            <dl className="grid grid-cols-[8.5rem_1fr] gap-x-3 gap-y-2">
              <dt className="text-muted">Стандарты</dt><dd>{d.standard_ref.join(", ") || "не указаны"}</dd>
              <dt className="text-muted">Серии</dt><dd>{d.families.length ? d.families.map((f) => getFamily(f).name).join(", ") : "вся продукция"}</dd>
            </dl>
            <Link className="btn mt-5" href={`/docs?sel=${d.id}`}>Добавить к архиву</Link>
          </section>
        </div>
        <DocViewer title={d.title} url={current.url} format={current.file_format} fileName={current.file_name} rev={current.rev} />
      </div>
    </div>
  );
}
