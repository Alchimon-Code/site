import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { QuickSearch } from "@/components/quick-search";
import { RfqButton, SiteNav } from "@/components/site-nav";
import { COMPANY } from "@/content/company";
import { RETRIEVED_AT } from "@/data/documents";
import { dateText } from "@/lib/format";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "АКЭЛ: серии, документы, заявка", template: "%s — АКЭЛ" },
  description: "Выключатели, шкафы НКУ, сухие трансформаторы и измерительные приборы АКЭЛ: параметры с указанием источника, редакции каталогов, спецификация и заявка.",
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="absolute -top-20 left-2 z-50 rounded-md bg-ink px-4 py-2 text-white focus:top-2">К содержанию</a>
        <header className="sticky top-0 z-50 border-b border-line bg-white print:hidden">
          <div className="shell relative flex h-16 items-center gap-3 lg:gap-6">
            <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight" aria-label="АКЭЛ, на главную"><span aria-hidden className="size-3 bg-accent" />АКЭЛ</Link>
            <div className="order-last lg:order-none"><SiteNav phone={COMPANY.phones[0]} search={<QuickSearch />} /></div>
            <div className="hidden min-w-0 flex-1 justify-end md:flex"><QuickSearch /></div>
            <a href={COMPANY.phones[0].href} className="hidden font-mono text-sm whitespace-nowrap hover:text-accent xl:block">{COMPANY.phones[0].text}</a>
            <div className="ml-auto md:ml-0"><RfqButton /></div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <footer className="mt-20 border-t border-line print:hidden">
          <div className="shell grid gap-x-12 gap-y-8 py-10 text-sm md:grid-cols-[1.3fr_1fr_1.2fr]">
            <address className="not-italic">
              {COMPANY.phones.map((p) => <a key={p.href} href={p.href} className="mr-5 inline-block py-0.5 font-mono text-lg font-medium hover:text-accent">{p.text}</a>)}
              <span className="mt-2 block text-muted">{COMPANY.hours}</span>
              <span className="mt-1 block max-w-[46ch] text-muted">{COMPANY.address}</span>
            </address>
            <ul className="grid content-start gap-1">
              {COMPANY.emails.map((e) => <li key={e.address} className="flex flex-wrap justify-between gap-x-4"><span className="text-muted">{e.topic}</span><a href={`mailto:${e.address}`} className="link-tap font-medium transition-colors hover:text-accent">{e.address}</a></li>)}
            </ul>
            <p className="text-muted">
              Параметры и фотографии взяты из каталогов и со страниц <a href={COMPANY.site} className="link whitespace-nowrap">ak-el.ru</a>, ссылки сверены {dateText(RETRIEVED_AT)}.
              Паспорта изделий в базу не загружены: перед заказом сверяйте данные с паспортом.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
