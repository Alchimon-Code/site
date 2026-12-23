import type { KeyboardEvent } from "react";

/** Стрелки вверх и вниз переводят фокус на тот же элемент соседней строки. Поля ввода не затрагиваются. */
export function moveByRow(e: KeyboardEvent<HTMLTableSectionElement>): void {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const el = e.target as HTMLElement;
  if (!el.matches("a, button, input[type=checkbox]")) return;
  const row = el.closest("tr");
  if (!row) return;
  const items = (r: Element) => [...r.querySelectorAll<HTMLElement>("a, button, input[type=checkbox]")];
  const index = items(row).indexOf(el);
  let next = row;
  do {
    const s = e.key === "ArrowDown" ? next.nextElementSibling : next.previousElementSibling;
    if (!(s instanceof HTMLTableRowElement)) return;
    next = s;
  } while (!items(next).length);
  e.preventDefault();
  const targets = items(next);
  (targets[index] ?? targets[0])?.focus();
}
