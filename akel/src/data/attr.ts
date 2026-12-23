import type { AttributeValue } from "@/domain/schemas";

type Scalar = string | number;
type Extra = { condition?: string; note?: string };

/** Значение из источника. */
export const val = (label: string, value: Scalar, unit: string | null, source_id: string, extra: Extra = {}): AttributeValue => ({
  label, value, unit, source_id, status: "documented",
  condition: extra.condition ?? null, alternatives: [], note: extra.note ?? null,
});

/** Источники расходятся: value — то, что показываем, alternatives — что написано в другом месте. */
export const conflict = (
  label: string, value: Scalar, unit: string | null, source_id: string,
  alternatives: { value: Scalar; source_id: string; where: string }[], extra: Extra = {},
): AttributeValue => ({ ...val(label, value, unit, source_id, extra), status: "conflict", alternatives });

export const passport = (label: string, unit: string | null = null, note?: string): AttributeValue => ({
  label, value: null, unit, source_id: null, status: "needs_passport", condition: null, alternatives: [], note: note ?? null,
});

export const na = (label: string): AttributeValue => ({
  label, value: null, unit: null, source_id: null, status: "not_applicable", condition: null, alternatives: [], note: null,
});

export const L = {
  in: "Номинальный ток In",
  poles: "Число полюсов",
  icu: "Отключающая способность",
  curve: "Характеристика / расцепитель",
  ip: "Степень защиты",
  mount: "Монтаж",
} as const;
