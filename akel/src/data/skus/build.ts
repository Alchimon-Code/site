import { DOCUMENTS } from "@/data/documents";
import { L, na, passport } from "@/data/attr";
import { toId } from "@/domain/normalize";
import type { AttributeValue, Sku, VerifiedStatus } from "@/domain/schemas";

type Input = Pick<Sku, "sku" | "sku_kind" | "name" | "family" | "category"> &
  Partial<Omit<Sku, "id" | "vendor" | "verified_status" | "datasheet_url">>;

export function sku(input: Input, base: VerifiedStatus = "catalog"): Sku {
  const s = {
    rated_current_a: passport(L.in, "А"),
    rated_current_series_a: [],
    poles: passport(L.poles),
    breaking_capacity_ka: passport(L.icu, "кА"),
    curve_or_type: passport(L.curve),
    ip_rating: passport(L.ip),
    mounting: passport(L.mount),
    enclosure: null,
    specs: [],
    datasheet_id: null,
    order_notes: [],
    ...input,
  };
  const attrs: AttributeValue[] = [
    s.rated_current_a, s.poles, s.breaking_capacity_ka, s.curve_or_type, s.ip_rating, s.mounting,
    ...(s.enclosure ? Object.values(s.enclosure) : []), ...s.specs,
  ];
  const doc = DOCUMENTS.find((d) => d.id === s.datasheet_id);
  return {
    ...s,
    id: toId(input.sku),
    vendor: "АКЭЛ",
    datasheet_url: doc?.revisions[0]?.url ?? null,
    verified_status: attrs.some((a) => a.status === "conflict") ? "conflict" : base,
  };
}

/** Для шкафов, трансформаторов, приборов и аксессуаров коммутационные параметры не имеют смысла. */
export const NOT_SWITCHGEAR = {
  poles: na(L.poles),
  breaking_capacity_ka: na(L.icu),
  curve_or_type: na(L.curve),
};
