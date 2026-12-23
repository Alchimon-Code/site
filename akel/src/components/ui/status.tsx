import { COVERAGE_LABEL, VERIFIED_HINT, VERIFIED_LABEL } from "@/domain/labels";
import type { Coverage, VerifiedStatus } from "@/domain/schemas";

type Mark = { sign: string; tone: string };

/** Статус различим без цвета: у каждого свой знак и текст. */
const VERIFIED: Record<VerifiedStatus, Mark> = {
  verified_passport: { sign: "✓", tone: "bg-green text-white" },
  catalog: { sign: "К", tone: "bg-ral-7035 text-ink" },
  conflict: { sign: "≠", tone: "bg-red text-white" },
  needs_passport: { sign: "?", tone: "bg-yellow text-ink" },
  MOCK_UNVERIFIED: { sign: "!", tone: "bg-ink text-white" },
};

const COVERAGE: Record<Coverage, Mark> = {
  matched: { sign: "✓", tone: "bg-green text-white" },
  needs_analog: { sign: "?", tone: "bg-yellow text-ink" },
  needs_deviation: { sign: "≠", tone: "bg-red text-white" },
};

export function Sign({ sign, tone }: Mark) {
  return <span aria-hidden className={`inline-grid size-4 shrink-0 place-items-center font-mono text-[11px] leading-none font-medium ${tone}`}>{sign}</span>;
}

/** about — параметры, по которым источники расходятся. */
export function VerifiedMark({ status, about = [] }: { status: VerifiedStatus; about?: string[] }) {
  return (
    <span className="inline-flex items-start gap-1.5" title={VERIFIED_HINT[status]}>
      <span className="mt-px"><Sign {...VERIFIED[status]} /></span>
      <span>{VERIFIED_LABEL[status]}{about.length > 0 && <span className="block text-2xs text-muted">{about.join("; ")}</span>}</span>
    </span>
  );
}

export function CoverageMark({ status }: { status: Coverage }) {
  return (
    <span className="inline-flex items-start gap-1.5">
      <span className="mt-0.5"><Sign {...COVERAGE[status]} /></span>
      <span>{COVERAGE_LABEL[status]}</span>
    </span>
  );
}
