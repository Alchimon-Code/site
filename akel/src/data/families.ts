import { conflict, val } from "@/data/attr";
import { DOCUMENTS } from "@/data/documents";
import type { AttributeValue, Category, ProductFamily } from "@/domain/schemas";

const SITE = "https://ak-el.ru";
const K = "web:katalog";
const V47 = "web:va47";
const T = "web:transformers";

const CONTACT = { breakers: "ak-el@ak-el.ru", transformers: "trafo@ak-el.ru", ups: "ups@ak-el.ru" } as const;

type Input = {
  slug: string; name: string; title: string; category: Category; path: string;
  a?: number | null; ka?: number | null; facts?: AttributeValue[]; contact?: string;
};

const family = (f: Input): ProductFamily => ({
  slug: f.slug, name: f.name, title: f.title, category: f.category, url: SITE + f.path,
  max_current_a: f.a ?? null, max_breaking_ka: f.ka ?? null, facts: f.facts ?? [],
  document_ids: DOCUMENTS.filter((d) => d.families.includes(f.slug)).map((d) => d.id),
  contact: f.contact ?? CONTACT.breakers,
});

const MCB_S = "/katalog/va-47/va-47-mcb-s/";
const kva = (text: string) => val("Мощность", text, "кВА", T);

/** Порядок массива — порядок в номенклатуре. */
export const FAMILIES: ProductFamily[] = [
  /* Воздушные */
  family({ slug: "vav-c", name: "ВАВ-С", title: "Воздушные выключатели Compact", category: "acb", path: "/katalog/vav_c.php", a: 4000, ka: 100 }),
  family({ slug: "vav-p", name: "ВАВ-Р", title: "Воздушные выключатели Premium", category: "acb", path: "/katalog/vav-p/", a: 7500, ka: 160 }),
  family({ slug: "vav-m", name: "ВАВ-М", title: "Воздушные выключатели Medium", category: "acb", path: "/katalog/vav-medium/", a: 6300, ka: 120 }),
  family({ slug: "vav-dc", name: "ВАВ-DC", title: "Воздушные выключатели постоянного тока", category: "acb", path: "/katalog/vav-dc/", a: 4000, ka: 65 }),
  family({ slug: "av2m", name: "АВ(2)М", title: "Замена выключателей АВМ и АВ2М в действующих НКУ", category: "acb", path: "/katalog/av2m/", a: 1600 }),
  /* Литой корпус */
  family({ slug: "va57", name: "ВА57", title: "Выключатели в литом корпусе", category: "mccb", path: "/katalog/va_57.php", a: 800, ka: 100 }),
  family({ slug: "va57-aksol-nr", name: "ВА57 AKSOL НР", title: "Выключатели в литом корпусе, термомагнитный расцепитель", category: "mccb", path: "/katalog/va57-aksol/", a: 1600, ka: 100 }),
  family({ slug: "va55", name: "ВА55", title: "Выключатели в литом корпусе", category: "mccb", path: "/katalog/va-55/", a: 1200, ka: 85,
    facts: [conflict("Наибольший номинальный ток", 1200, "А", K, [{ value: 1600, source_id: "cat-va55-nr-eb@07.2026", where: "каталог исполнения НР/ЭБ" }])] }),
  family({ slug: "va55-pro", name: "ВА55-PRO", title: "Выключатели в литом корпусе, исполнения до 690 В", category: "mccb", path: "/katalog/va_55_pro/", a: 1600, ka: 85 }),
  /* Модульные */
  family({ slug: "mcb-s", name: "ВА47 MCB-S", title: "Модульные выключатели 6 кА", category: "mcb", path: MCB_S, a: 63, ka: 6 }),
  family({ slug: "mcb-sl", name: "ВА47 MCB-SL", title: "Модульные выключатели 6 кА", category: "mcb", path: MCB_S, a: 63, ka: 6 }),
  family({ slug: "mcb-m120h", name: "ВА47 MCB-120H", title: "Модульные выключатели 80–125 А", category: "mcb", path: MCB_S, a: 125, ka: 10 }),
  family({ slug: "mcb-nhl", name: "ВА47 MCB-N/H/L", title: "Модульные выключатели AC и DC", category: "mcb", path: "/katalog/va-47/va-47-modul/", a: 125, ka: 10 }),
  family({ slug: "va47-aksol", name: "ВА47 Aksol", title: "Модульные выключатели AC и DC", category: "mcb", path: "/katalog/va-47/va-47-aksol/", a: 125, ka: 15 }),
  family({ slug: "hbsol", name: "ВА47 Hbsol", title: "Модульные выключатели повышенной отключающей способности", category: "mcb", path: "/katalog/va-47/va-47-hbsol/", a: 63, ka: 25 }),
  family({ slug: "hbsol-dc", name: "ВА47 Hbsol-DC", title: "Модульные выключатели до 1000 В DC", category: "mcb", path: "/katalog/va-47/va47-hbsol-dc/", a: 80, ka: 20 }),
  family({ slug: "mcb-accessories", name: "Аксессуары ВА47", title: "Контакты и расцепители для MCB-S и MCB-SL", category: "accessory", path: MCB_S }),
  /* Дифзащита, нагрузка */
  family({ slug: "arp", name: "ВА47 ARP", title: "Дифференциальные автоматы 1P+N", category: "rcd", path: MCB_S, ka: 4.5 }),
  family({ slug: "vdn", name: "ВА47 VDN", title: "Устройства защитного отключения", category: "rcd", path: MCB_S, a: 63 }),
  family({ slug: "mcd", name: "ВА47 MCD", title: "Модульные выключатели нагрузки", category: "switch", path: MCB_S, a: 125 }),
  family({ slug: "vn-is-aksol", name: "ВН-IS-AKSOL", title: "Выключатели нагрузки 16–3200 А", category: "switch", path: "/katalog/bh-is-aksol/", a: 3200 }),
  /* Шкафы */
  family({ slug: "akset", name: "AkSet", title: "НКУ, форма секционирования 4b", category: "enclosure", path: "/katalog/akset/", a: 7500 }),
  family({ slug: "kub", name: "KUB", title: "Сборные напольные шкафы для автоматизации и распределения", category: "enclosure", path: "/katalog/kub/", a: 3200 }),
  family({ slug: "twinset", name: "TwinSet", title: "Напольные и настенные шкафы IP55", category: "enclosure", path: "/katalog/twinset/", a: 1000 }),
  family({ slug: "comfort", name: "Comfort", title: "Навесные и встраиваемые шкафы", category: "enclosure", path: "/katalog/comfort/", a: 125 }),
  /* Трансформаторы */
  family({ slug: "akelcast-ls", name: "AKELCAST LS", title: "Трансформаторы с литой изоляцией", category: "transformer", path: "/katalog/dry_transformers/ls/", facts: [kva("100–6300")], contact: CONTACT.transformers }),
  family({ slug: "akelcast-st", name: "AKELCAST ST", title: "Трансформаторы с литой изоляцией", category: "transformer", path: "/katalog/dry_transformers/st/", facts: [kva("16–4000")], contact: CONTACT.transformers }),
  family({ slug: "akelcast-vpi", name: "AKELCAST VPI", title: "Трансформаторы с воздушно-барьерной изоляцией", category: "transformer", path: "/katalog/dry_transformers/vpi/", facts: [kva("63–6300")], contact: CONTACT.transformers }),
  /* Прочее */
  family({ slug: "mac-akel", name: "MAC-AKEL", title: "Многофункциональные измерительные приборы", category: "meter", path: "/katalog/mac-akel/" }),
  family({ slug: "ups-1ph", name: "Однофазные ИБП", title: "Источники бесперебойного питания", category: "ups", path: "/katalog/power-supply/", facts: [val("Мощность", "до 100", "кВА", K)], contact: CONTACT.ups }),
];

/** Источники сводных значений max_current_a и max_breaking_ka. */
export const familyRangeSource = (f: ProductFamily) => (f.name.startsWith("ВА47") ? V47 : K);

/** Направления, которые есть на сайте производителя, но в эту базу не перенесены. */
export const NOT_LOADED: { name: string; url: string }[] = [
  ["Вакуумные выключатели 12–40,5 кВ", "/katalog/vv/"], ["Вакуумные контакторы", "/katalog/vacuum-contactors/"],
  ["Преобразователи частоты AKTIVAR", "/katalog/aktivar/"], ["АВР ATSE", "/katalog/avr-atse/"],
  ["Контакторы ВА47 МС/КМ", "/katalog/va47/"], ["Выключатели-разъединители ВН-IS", "/katalog/bh-is/"],
  ["Предохранители SF-1000VDC", "/katalog/sf-1000vdc/"], ["Реле контроля РКФ, РКН, РКТ", "/katalog/rele-kontrolya-toka-i-napryazheniya/"],
  ["УЗИП ВА47", "/katalog/va47-uzip/"], ["Реле защиты двигателя ЭМР", "/katalog/emr-akel/"],
  ["Трёхфазные ИБП", "/katalog/three-phase-ups/"], ["Аккумуляторные батареи", "/katalog/akb-akel/"],
].map(([name, path]) => ({ name: name!, url: SITE + path! }));
