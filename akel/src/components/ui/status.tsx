import { Icon, type IconName } from "./icon";
import { COVERAGE_LABEL, VERIFIED_HINT, VERIFIED_LABEL } from "@/domain/labels";
import type { Coverage, VerifiedStatus } from "@/domain/schemas";

type Mark = { sign: IconName; tone: string };

/** Статус различим без цвета: у каждого свой знак и текст. */
const VERIFIED: Record<VerifiedStatus, Mark> = {
  verified_passport: { sign: "check", tone: "bg-green-soft text-green" },
  catalog: { sign: "book", tone: "bg-panel text-muted" },
  conflict: { sign: "differs", tone: "bg-amber-soft text-amber" },
  needs_passport: { sign: "unknown", tone: "bg-plate text-ink" },
  MOCK_UNVERIFIED: { sign: "alert", tone: "bg-ink text-white" },
};

const COVERAGE: Record<Coverage, Mark> = {
  matched: { sign: "check", tone: "bg-green-soft text-green" },
  needs_analog: { sign: "unknown", tone: "bg-red-soft text-red" },
  needs_deviation: { sign: "differs", tone: "bg-amber-soft text-amber" },
};

function Pill({ sign, tone, children }: Mark & { children: string }) {
  return <span className={`pill ${tone}`}><Icon name={sign} className="size-3.5" />{children}</span>;
}

/** about — параметры, по которым источники расходятся. */
export function VerifiedMark({ status, about = [] }: { status: VerifiedStatus; about?: string[] }) {
  return (
    <span title={VERIFIED_HINT[status]}>
      <Pill {...VERIFIED[status]}>{VERIFIED_LABEL[status]}</Pill>
      {about.length > 0 && <span className="mt-1 block text-2xs text-muted">{about.join("; ")}</span>}
    </span>
  );
}

export const CoverageMark = ({ status }: { status: Coverage }) => <Pill {...COVERAGE[status]}>{COVERAGE_LABEL[status]}</Pill>;
