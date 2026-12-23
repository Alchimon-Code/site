import { Icon } from "./icon";
import type { AttributeValue } from "@/domain/schemas";
import { num, PASSPORT_TEXT } from "@/lib/format";

const MONO = /\d/;

/** plain — без моноширинного шрифта, для крупных чисел. Значение параметра. Расхождение показывает оба числа, пробел в данных назван прямо. */
export function Attr({ a, plain = false }: { a: AttributeValue; plain?: boolean }) {
  if (a.status === "not_applicable") return <span className="text-muted"><span aria-hidden>—</span><span className="sr-only">не применяется</span></span>;
  if (a.value === null) return <span className="text-muted">{PASSPORT_TEXT}</span>;
  const cls = plain ? "" : typeof a.value === "number" || MONO.test(a.value) ? "font-mono" : "";
  const unit = a.unit ? `\u00A0${a.unit}` : "";
  return (
    <span className={cls}>
      {num(a.value)}{unit}
      {a.alternatives.map((x) => (
        <span key={`${x.source_id}${x.where}`} className="text-amber"><span aria-hidden>{" "}<Icon name="differs" className="mb-0.5 inline size-[0.85em]" />{" "}</span><span className="sr-only">, в другом источнике </span>{num(x.value)}{unit}</span>
      ))}
    </span>
  );
}
