"use client";

import { COMPANY, GENERAL_EMAIL } from "@/content/company";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="note-error my-8 max-w-[70ch]">
      <h1>Страница не открылась</h1>
      <p className="mt-2">Повторите попытку. Черновик заявки хранится в браузере, ошибка его не затронула.</p>
      <button type="button" className="btn mt-3" onClick={reset}>Повторить</button>
      <p className="mt-3 text-xs">Если не помогло, напишите на <a className="link font-mono" href={`mailto:${GENERAL_EMAIL}`}>{GENERAL_EMAIL}</a> или позвоните {COMPANY.phones[0].text}.{error.digest && <> Код ошибки: <span className="font-mono">{error.digest}</span>.</>}</p>
    </div>
  );
}
