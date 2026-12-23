"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRfq } from "@/lib/rfq-store";

const ITEMS = [
  { href: "/", label: "Серии" },
  { href: "/catalog", label: "Каталог" },
  { href: "/compare", label: "Сравнение" },
  { href: "/docs", label: "Документы" },
  { href: "/rfq", label: "Заявка" },
];

export function SiteNav() {
  const path = usePathname();
  const { draft } = useRfq();
  return (
    <nav aria-label="Основная" className="relative -mx-1.5 overflow-x-auto sm:-mx-1">
      <ul className="flex">
        {ITEMS.map(({ href, label }) => {
          const active = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
          const count = href === "/rfq" ? draft.lines.length : 0;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center border-b-4 px-1.5 font-cond text-base sm:px-3 font-medium whitespace-nowrap ${active ? "border-blue" : "border-transparent hover:border-line-strong"}`}
              >
                {label}
                {count > 0 && <span className="ml-1.5 bg-ink px-1.5 font-mono text-2xs text-white">{count}<span className="sr-only"> поз.</span></span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
