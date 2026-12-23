import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { QuickSearch } from "@/components/quick-search";
import { SiteNav } from "@/components/site-nav";
import { COMPANY } from "@/content/company";
import { RETRIEVED_AT } from "@/data/documents";
import { dateText } from "@/lib/format";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "АКЭЛ: серии, документы, заявка", template: "%s — АКЭЛ" },
  description: "Выключатели, шкафы НКУ, сухие трансформаторы и измерительные приборы АКЭЛ: параметры с указанием источника, редакции каталогов, спецификация и заявка.",
};
export const viewport: Viewport = { themeColor: "#cbd0cc" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="absolute -top-20 left-2 z-50 bg-white px-3 py-2 focus:top-2">К содержанию</a>
        <header className="border-b border-line-strong bg-ral-7035 print:hidden">
          <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-x-6 gap-y-1 px-4 pt-2 lg:flex-nowrap lg:pt-1">
            <Link href="/" className="font-cond text-2xl font-semibold tracking-wide" aria-label="АКЭЛ, на главную">АКЭЛ</Link>
            <a href={COMPANY.phones[0].href} className="ml-auto font-mono whitespace-nowrap lg:order-3 lg:ml-0">{COMPANY.phones[0].text}</a>
            <div className="w-full lg:order-2 lg:ml-auto lg:w-auto lg:flex-1 lg:justify-items-end lg:grid"><QuickSearch /></div>
            <div className="min-w-0 max-w-full lg:order-1"><SiteNav /></div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1560px] flex-1 px-4 py-5 outline-none">{children}</main>
        <footer className="mt-8 bg-ral-7012 text-white print:hidden">
          <div className="mx-auto grid max-w-[1560px] gap-x-10 gap-y-4 px-4 py-5 text-xs md:grid-cols-[1.4fr_1fr_1.2fr]">
            <address className="not-italic">
              {COMPANY.address}<br />
              {COMPANY.phones.map((p) => <a key={p.href} href={p.href} className="mr-4 font-mono underline underline-offset-2">{p.text}</a>)}
              <br />{COMPANY.hours}
            </address>
            <ul>
              {COMPANY.emails.map((e) => <li key={e.address}>{e.topic}: <a href={`mailto:${e.address}`} className="font-mono underline underline-offset-2">{e.address}</a></li>)}
            </ul>
            <p>
              Параметры перенесены из каталогов и страниц <a href={COMPANY.site} className="underline underline-offset-2">ak-el.ru</a>, ссылки сверены {dateText(RETRIEVED_AT)}.
              Паспорта изделий в базу не загружены: перед заказом сверяйте данные с паспортом.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
