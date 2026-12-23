import type { CrossReference } from "@/domain/schemas";

const BASE = [
  "Меняется конструкция: на монтажное основание установлен новый выключатель ВА57, ВА55 или ВАВ, к шинам он подключается через выводы-адаптеры.",
  "Сверьте Icu, уставки расцепителя, вспомогательные контакты и привод с проектом: производитель их равенство не заявляет.",
];
const WITHDRAWABLE = "Выкатное исполнение выбирают отдельно. «ВК» ставится на штатные рельсы, «ВБ» требует сверления рельсов и шин.";

/** Программа замены со страницы серии АВ(2)М. Других подтверждённых соответствий у производителя не опубликовано. */
export const CROSS_REFERENCES: CrossReference[] = ["4", "10", "15", "20"].flatMap((size) => [
  {
    id: `av2m-${size}-fixed`, from_vendor: null,
    from_codes: [`АВМ-${size}Н`, `АВМ-${size}С`, `АВ2М-${size}Н`, `АВ2М-${size}С`],
    to_code: `АВ(2)М-${size}Н/С`, to_family: "av2m", status: "functional" as const, deviations: BASE, source_id: "web:av2m",
  },
  {
    id: `av2m-${size}-withdrawable`, from_vendor: null,
    from_codes: [`АВМ-${size}НВ`, `АВМ-${size}СВ`, `АВ2М-${size}НВ`, `АВ2М-${size}СВ`],
    to_code: `АВ(2)М-${size}НВ/СВ`, to_family: "av2m", status: "functional" as const, deviations: [...BASE, WITHDRAWABLE], source_id: "web:av2m",
  },
]);
