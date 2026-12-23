"use client";

import { useId, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  label: string;
  value: string;
  /** Возвращает текст ошибки, если значение не принято: тогда поле остаётся с введённым текстом. */
  onCommit: (v: string) => string | void;
  /** compact — подпись скрыта на широком экране, где её заменяет шапка столбца. */
  compact?: boolean;
  multiline?: boolean;
};

/** Поле пишет в черновик по Enter или при уходе с него, а не на каждую букву. */
export function CommitField({ label, value, onCommit, compact, multiline, className = "", ...rest }: Props) {
  const id = useId();
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [problem, setProblem] = useState("");
  if (seen !== value) { setSeen(value); setText(value); setProblem(""); }

  const commit = () => { if (text !== value) setProblem(onCommit(text) ?? ""); else setProblem(""); };
  const shared = {
    id, value: text, className: `field ${className}`, onBlur: commit,
    "aria-invalid": problem ? (true as const) : undefined, "aria-describedby": problem ? `${id}-p` : undefined,
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={`label ${compact ? "lg:sr-only" : ""}`}>{label}</label>
      {multiline
        ? <textarea {...shared} rows={2} maxLength={rest.maxLength} onChange={(e) => setText(e.target.value)} />
        : <input {...rest} {...shared} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }} />}
      {problem && <p id={`${id}-p`} className="mt-1 text-2xs text-red">{problem}</p>}
    </div>
  );
}
