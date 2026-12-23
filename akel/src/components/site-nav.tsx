"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useRfq } from "@/lib/rfq-store";
import { Icon } from "./ui/icon";

const ITEMS = [
  { href: "/", label: "Серии" },
  { href: "/catalog", label: "Каталог" },
  { href: "/compare", label: "Сравнение" },
  { href: "/docs", label: "Документы" },
];
const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

export function SiteNav({ phone, search }: { phone: { href: string; text: string }; search: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Основная" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" className="btn size-10 px-0 lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        <Icon name={open ? "close" : "menu"} /><span className="sr-only">Меню</span>
      </button>
      <div id="menu" className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full border-y border-line bg-white px-4 py-3 shadow-pop lg:static lg:block lg:border-0 lg:p-0 lg:shadow-none`}>
        <div className="mb-3 md:hidden">{search}</div>
        <ul className="lg:flex lg:gap-1">
          {ITEMS.map(({ href, label }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center rounded-md px-3 text-lg font-medium transition-colors lg:min-h-10 lg:text-sm ${active ? "bg-panel text-ink" : "text-muted hover:text-ink"}`}>{label}</Link>
              </li>
            );
          })}
          <li className="mt-2 border-t border-line pt-2 lg:hidden"><a href={phone.href} className="flex min-h-12 items-center px-3 font-mono">{phone.text}</a></li>
        </ul>
      </div>
    </nav>
  );
}

export function RfqButton() {
  const path = usePathname();
  const n = useRfq().draft.lines.length;
  return (
    <Link href="/rfq" aria-current={path === "/rfq" ? "page" : undefined} className="btn btn-ink">
      Заявка{n > 0 && <span className="rounded-sm bg-white px-1.5 font-mono text-xs text-ink">{n}<span className="sr-only"> поз.</span></span>}
    </Link>
  );
}
