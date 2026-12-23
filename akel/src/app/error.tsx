"use client";

import { COMPANY, GENERAL_EMAIL } from "@/content/company";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="shell py-16 lg:py-24">
      <h1>Страница не открылась</h1>
      <p className="mt-4 max-w-[60ch] text-lg text-muted">Повторите попытку. Черновик заявки хранится в браузере, ошибка его не затронула.</p>
      <button type="button" className="btn btn-ink mt-8" onClick={reset}>Повторить</button>
      <p className="mt-6 text-sm text-muted">Если не помогло, напишите на <a className="link" href={`mailto:${GENERAL_EMAIL}`}>{GENERAL_EMAIL}</a> или позвоните {COMPANY.phones[0].text}.{error.digest && <> Код ошибки: <span className="font-mono">{error.digest}</span>.</>}</p>
    </div>
  );
}
