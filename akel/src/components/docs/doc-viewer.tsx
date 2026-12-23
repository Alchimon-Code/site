"use client";

import { useState } from "react";
import type { DocumentRevision } from "@/domain/schemas";

type Props = { title: string; url: string; format: DocumentRevision["file_format"]; fileName: string; rev: string | null };

/** Показывает сам файл. Если это невозможно, выводит его данные, а не условную картинку. */
export function DocViewer({ title, url, format, fileName, rev }: Props) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  if (format === "JPG" && !failed)
    // eslint-disable-next-line @next/next/no-img-element -- скан с сайта производителя, оптимизация исказила бы документ
    return <a href={url}><img src={url} alt={`${title}, скан документа`} className="max-h-[80dvh] max-w-full border border-line-strong" onError={() => setFailed(true)}
      ref={(img) => { if (img?.complete && img.naturalWidth === 0) setFailed(true); /* ошибка случилась до гидратации, onError её уже не поймает */ }} /></a>;

  if (format === "PDF" && open)
    return (
      <div>
        <iframe src={url} title={title} className="h-[78dvh] w-full border border-line-strong bg-panel" />
        <p className="mt-1 text-xs text-muted">Если окно пустое, браузер или сайт производителя не разрешает встроенный просмотр. <a className="link" href={url}>Откройте файл отдельно</a>.</p>
      </div>
    );

  return (
    <div className="grid min-h-64 content-center justify-items-start gap-2 border border-line-strong bg-panel p-6">
      <p className="font-mono break-all">{fileName}</p>
      <p>{format}{rev && <>, редакция <span className="font-mono">{rev}</span></>}</p>
      {failed && <p className="text-red" role="status">Изображение не загрузилось с сайта производителя.</p>}
      {format !== "PDF" && format !== "JPG" && <p>Просмотр формата {format} на странице не поддерживается. Откройте файл в САПР.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {format === "PDF" && <button type="button" className="btn btn-main" onClick={() => setOpen(true)}>Показать PDF</button>}
        {failed && <button type="button" className="btn" onClick={() => setFailed(false)}>Повторить</button>}
        <a className="btn" href={url}>Открыть на ak-el.ru</a>
      </div>
      {format === "PDF" && <p className="text-xs text-muted">Каталоги большие, поэтому файл загружается только по нажатию.</p>}
    </div>
  );
}
