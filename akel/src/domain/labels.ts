import type { Category, Coverage, CrossStatus, DocumentType, SkuKind, SpecGroup, VerifiedStatus } from "./schemas";

export const CATEGORY_LABEL: Record<Category, string> = {
  mcb: "Модульные выключатели",
  rcd: "Дифференциальная защита",
  switch: "Выключатели нагрузки",
  mccb: "Выключатели в литом корпусе",
  acb: "Воздушные выключатели",
  enclosure: "Шкафы и НКУ",
  transformer: "Сухие трансформаторы",
  meter: "Измерительные приборы",
  accessory: "Аксессуары",
  mv: "Вакуумная техника 1,14–40,5 кВ",
  drive: "Преобразователи частоты",
  ats: "АВР",
  ups: "ИБП и батареи",
  contactor: "Контакторы и защита двигателя",
  fuse: "Предохранители",
  relay: "Реле и автоматика",
};

export const VERIFIED_LABEL: Record<VerifiedStatus, string> = {
  verified_passport: "Сверено с паспортом",
  catalog: "По каталогу",
  conflict: "Источники расходятся",
  needs_passport: "Требует подтверждения по паспорту",
  MOCK_UNVERIFIED: "MOCK_UNVERIFIED",
};

export const VERIFIED_HINT: Record<VerifiedStatus, string> = {
  verified_passport: "Параметры сверены с паспортом изделия.",
  catalog: "Параметры взяты из каталога производителя. С паспортом изделия не сверялись.",
  conflict: "В документах производителя указаны разные значения одного параметра. До заказа запросите паспорт.",
  needs_passport: "В открытых документах нет данных, необходимых для заказа.",
  MOCK_UNVERIFIED: "Тестовая запись.",
};

export const SKU_KIND_LABEL: Record<SkuKind, string> = {
  article: "Артикул",
  order_block: "Коммутационный блок",
  type_designation: "Обозначение типа",
  model: "Модель",
};

export const CROSS_LABEL: Record<CrossStatus, string> = {
  exact: "Точный аналог",
  functional: "Функциональная замена",
  derated: "Параметры ниже исходных",
  unverified: "Не подтверждено",
};

export const DOC_TYPE_LABEL: Record<DocumentType, string> = {
  catalog: "Каталоги",
  manual: "Руководства по эксплуатации",
  certificate: "Сертификаты и декларации",
  questionnaire: "Опросные листы",
  schematics: "Альбомы схем",
  dwg: "Чертежи DXF/DWG",
  step: "3D-модели STEP",
};

export const GROUP_LABEL: Record<SpecGroup, string> = {
  main: "Основное оборудование",
  spares_commissioning: "ЗИП ПНР",
  spares_2y: "ЗИП 2 года",
  options: "Опции/монтаж",
};

export const COVERAGE_LABEL: Record<Coverage, string> = {
  matched: "Подобрано",
  needs_analog: "Нужен аналог",
  needs_deviation: "Требуется лист отклонений",
};
