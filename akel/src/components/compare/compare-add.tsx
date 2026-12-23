"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { errorText, matchCodes } from "@/lib/api-client";
import { COMPARE_MAX } from "@/lib/limits";

export function CompareAdd({ ids, onlyDiff }: { ids: string[]; onlyDiff: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const full = ids.length >= COMPARE_MAX;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) { setProblem("Введите код."); return; }
    setBusy(true);
    setProblem("");
    try {
      const [m] = await matchCodes([code]);
      if (m?.kind === "exact" || m?.kind === "block") {
        if (ids.includes(m.brief.id)) setProblem(`${m.brief.sku} уже в таблице.`);
        else {
          const q = new URLSearchParams([...ids, m.brief.id].map((id) => ["id", id]));
          if (onlyDiff) q.set("diff", "1");
          router.push(`/compare?${q}`, { scroll: false });
          setCode("");
          if (m.kind === "block" && m.tail) setProblem(`Добавлен блок ${m.brief.sku}. Исполнение «${m.tail}» в сравнении не учитывается.`);
        }
      } else if (m?.kind === "cross") setProblem(`Для этого кода есть программа замены на ${m.cross.to_code}, но параметров в базе нет: сравнивать не с чем.`);
      else setProblem("Такого кода в базе нет. Похожий код не подставляется: сравнение должно идти по точной позиции.");
    } catch (err) {
      setProblem(errorText(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={add} className="mt-6 flex flex-wrap items-end gap-2 print:hidden">
      <div className="w-full sm:w-80">
        <label htmlFor="cmp" className="label">Код позиции</label>
        <input id="cmp" className="field font-mono" value={code} disabled={full} onChange={(e) => setCode(e.target.value)} aria-describedby="cmp-msg" placeholder={ids.length ? "" : "300053"} />
      </div>
      <button className="btn btn-ink" disabled={full || busy}>Добавить</button>
      <p id="cmp-msg" role="status" className="basis-full text-sm">{full ? `В таблице уже ${COMPARE_MAX} позиций. Уберите одну, чтобы добавить другую.` : problem}</p>
    </form>
  );
}
