import type { DocumentRevision, EngineeringDocument } from "@/domain/schemas";

/** Дата, на которую сверены ссылки и редакции. */
export const RETRIEVED_AT = "2026-12-23";

const PDF = "https://ak-el.ru/upload/pdf/";
const IMG = "https://ak-el.ru/upload/img/";
const CERT = `${IMG}katalog/certificates/`;

const DIRS = "Техподдержка, раздел «Каталоги»";

type RevInput = Pick<DocumentRevision, "url" | "linked_from"> & Partial<DocumentRevision>;

/** Имя файла берётся из URL: это имя, под которым файл лежит у производителя. */
function rev(input: RevInput): DocumentRevision {
  const file_name = decodeURIComponent(input.url.split("/").at(-1) ?? "");
  const ext = file_name.split(".").at(-1)?.toLowerCase();
  const [m, y] = (input.rev ?? "").split(".");
  return {
    rev: null,
    valid_until: null,
    sha256: null,
    note: null,
    effective_date: m && y ? `${y}-${m}` : null,
    file_format: ext === "jpg" ? "JPG" : ext === "stp" ? "STEP" : "PDF",
    file_name,
    ...input,
  };
}

const catalog = (
  id: string, title: string, families: string[], revisions: RevInput[], standard_ref: string[] = [],
): EngineeringDocument => ({ id, title, type: "catalog", families, standard_ref, revisions: revisions.map(rev) });

const certificate = (
  id: string, title: string, families: string[], revision: RevInput, standard_ref: string[] = [],
): EngineeringDocument => ({ id, title, type: "certificate", families, standard_ref, revisions: [rev(revision)] });

const MCCB_CERT_FAMILIES = ["va55-pro", "va57", "va57-aksol-nr"];

export const DOCUMENTS: EngineeringDocument[] = [
  /* ---------- Каталоги ---------- */
  catalog("cat-general", "Общий каталог продукции АКЭЛ", [], [
    { url: `${PDF}%D0%9E%D0%B1%D1%89%D0%B8%D0%B9%20%D0%BA%D0%B0%D1%82%D0%B0%D0%BB%D0%BE%D0%B3_10.2025-%D1%81.pdf`, rev: "10.2025", linked_from: "Главная", note: "244 МБ по данным сайта." },
  ]),
  catalog("cat-brief", "Краткий каталог продукции АКЭЛ", [], [
    { url: `${PDF}2.0%20%D0%9E%D0%B1%D1%89%D0%B8%D0%B9%20%D0%BA%D0%B0%D1%82%D0%B0%D0%BB%D0%BE%D0%B3-%D1%81.pdf`, linked_from: "Главная", note: "1,76 МБ по данным сайта." },
  ]),
  catalog("cat-mcb-s", "ВА47 MCB-S, MCB-SL, M120H, MCD, ARP, VDN", ["mcb-s", "mcb-sl", "mcb-m120h", "mcd", "arp", "vdn", "mcb-accessories"], [
    { url: `${PDF}BA47-MCB-S.pdf`, linked_from: DIRS },
  ], ["ГОСТ IEC 60898-1", "ГОСТ IEC 60947-2", "ГОСТ IEC 60947-3", "ГОСТ IEC 61008-1", "ГОСТ IEC 61009-1"]),
  catalog("cat-mcb-nhl", "ВА47 MCB-N/H/L", ["mcb-nhl"], [
    { url: `${PDF}BA47%20N-H-L%2012.2026-%D1%81.pdf`, rev: "12.2026", linked_from: DIRS },
  ]),
  catalog("cat-mcb-aksol", "ВА47 Aksol", ["va47-aksol"], [
    { url: `${PDF}BA47_AKSOL_10.2026-%D1%81.pdf`, rev: "10.2026", linked_from: DIRS },
  ]),
  catalog("cat-hbsol", "ВА47 Hbsol", ["hbsol"], [
    { url: `${PDF}BA47_HBSOL%2004.2026--%D1%81.pdf`, rev: "04.2026", linked_from: DIRS },
  ]),
  catalog("cat-hbsol-dc", "ВА47 Hbsol-DC", ["hbsol-dc"], [
    { url: `${PDF}BA47_HBSOL-DC_10.2026.pdf`, rev: "10.2026", linked_from: DIRS },
  ]),
  catalog("cat-vav-c", "ВАВ-Compact (ВАВ-С)", ["vav-c"], [
    { url: `${PDF}%D0%92%D0%90%D0%92-%D0%A1_12.2026.pdf`, rev: "12.2026", linked_from: "Страница серии ВАВ-C" },
    { url: `${PDF}%D0%92%D0%90%D0%92-%D0%A1_04.2026.pdf`, rev: "04.2026", linked_from: DIRS },
  ]),
  catalog("cat-vav-p", "ВАВ-Premium (ВАВ-Р)", ["vav-p"], [
    { url: `${IMG}%D0%92%D0%90%D0%92-%D0%A0_12.2026-%D1%81.pdf`, rev: "12.2026", linked_from: "Страница серии ВАВ-P" },
    { url: `${IMG}%D0%92%D0%90%D0%92-%D0%A0_03.2026--%D1%81.pdf`, rev: "03.2026", linked_from: DIRS },
  ]),
  catalog("cat-vav-p-2000", "ВАВ-Р 2000AF, выдержка из каталога", ["vav-p"], [
    { url: `${PDF}BAB-P_2000.pdf`, linked_from: "Страница ВАВ-Р 2000AF" },
  ]),
  catalog("cat-vav-p-4000", "ВАВ-Р 4000AF, выдержка из каталога", ["vav-p"], [
    { url: `${PDF}BAB-P_4000.pdf`, linked_from: "Страница ВАВ-Р 4000AF" },
  ]),
  catalog("cat-vav-m", "ВАВ-М", ["vav-m"], [
    { url: `${PDF}%D0%92%D0%90%D0%92-%D0%9C_07.2026.pdf`, rev: "07.2026", linked_from: DIRS },
  ]),
  catalog("cat-va57", "ВА57", ["va57"], [
    { url: `${PDF}BA57_04.2026-%D1%81.pdf`, rev: "04.2026", linked_from: DIRS },
  ], ["IEC 60947-2"]),
  catalog("cat-va57-aksol-nr", "ВА57-AKSOL НР", ["va57-aksol-nr"], [
    { url: `${PDF}%D0%92%D0%9057-AKSOL%20%D0%9D%D0%A0%2011.2025-%D1%81.pdf`, rev: "11.2025", linked_from: DIRS },
  ]),
  catalog("cat-va55-pro", "ВА55-PRO", ["va55-pro"], [
    { url: `${PDF}%D0%92%D0%9055-PRO_12.2026.pdf`, rev: "12.2026", linked_from: "Страница серии ВА55-PRO" },
    { url: `${IMG}%D0%92%D0%9055-PRO_07.2026.pdf`, rev: "07.2026", linked_from: DIRS },
  ]),
  catalog("cat-va55-nr-tr", "ВА55 НР/ТР, 15–1200 А", ["va55"], [
    { url: `${PDF}B%D0%9055_%D0%9D%D0%A0-%D0%A2%D0%A0_02.2026-%D1%81.pdf`, rev: "02.2026", linked_from: DIRS },
    { url: `${PDF}B55_catalog_07_2021.pdf`, rev: "07.2021", linked_from: "Старая страница ВА55 (va_55_.php)", note: "Каталог 2021 года охватывает серию целиком, без деления на НР/ТР и НР/ЭБ." },
  ]),
  catalog("cat-va55-nr-eb", "ВА55 НР/ЭБ, 16–1600 А", ["va55"], [
    { url: `${PDF}%D0%92%D0%9055_%D0%9D%D0%A0-%D0%AD%D0%91_07.2026.pdf`, rev: "07.2026", linked_from: DIRS },
  ]),
  catalog("cat-vn-is-aksol", "ВН-IS-AKSOL", ["vn-is-aksol"], [
    { url: `${PDF}%D0%92%D0%9D-IS-AKSOL_10.2025.pdf`, rev: "10.2025", linked_from: "Страница серии ВН-IS-AKSOL" },
  ]),
  catalog("cat-retrofit", "АВ(2)М на базе выключателей АКЭЛ", ["av2m"], [
    { url: `${PDF}Retrofit.pdf`, linked_from: "Страница серии АВ(2)М" },
  ]),
  catalog("cat-akset", "НКУ AkSet", ["akset"], [
    { url: `${PDF}%D0%9D%D0%9A%D0%A3%20AkSet%2002.2025-.pdf`, rev: "02.2025", linked_from: DIRS },
  ], ["МЭК 61641"]),
  catalog("cat-kub", "Шкафы KUB", ["kub"], [
    { url: `${PDF}AKEL%20KUB_11.2026_.pdf`, rev: "11.2026", linked_from: DIRS },
  ], ["ГОСТ IEC 61439-1-2013", "ГОСТ IEC 61439-2-2015", "ГОСТ 14254-2015"]),
  catalog("cat-twinset", "Шкафы TwinSet", ["twinset"], [
    { url: `${PDF}TwinSet_06.2026.pdf`, rev: "06.2026", linked_from: DIRS, note: "В имени файла 06.2026, в свойствах PDF — «TwinSet_12.2026». Какая редакция действует, нужно подтвердить." },
  ]),
  catalog("cat-comfort", "Шкафы Comfort", ["comfort"], [
    { url: `${PDF}COMFORT_11.2026.pdf`, rev: "11.2026", linked_from: "Страница серии Comfort" },
    { url: `${PDF}COMFORT_06.2026.pdf`, rev: "06.2026", linked_from: DIRS },
  ]),
  catalog("cat-akelcast-ls", "Трансформаторы AKELCAST LS", ["akelcast-ls"], [
    { url: `${PDF}AKELCAST%20LS_07.2026.pdf`, rev: "07.2026", linked_from: DIRS },
    { url: `${PDF}AKELCAST%20LS.pdf`, linked_from: "Карточки LS 1000/1600/2000 кВА", note: "Редакция в имени файла не указана." },
  ], ["ГОСТ Р 52719-2007", "ГОСТ Р 54827-2011"]),
  catalog("cat-akelcast-st", "Трансформаторы AKELCAST ST", ["akelcast-st"], [
    { url: `${PDF}AKELCAST_ST%2012.2025-%D1%81.pdf`, rev: "12.2025", linked_from: DIRS },
  ], ["ГОСТ Р 52719-2007", "ГОСТ Р 54827-2011"]),
  catalog("cat-akelcast-vpi", "Трансформаторы AKELCAST VPI", ["akelcast-vpi"], [
    { url: `${PDF}AKELCAST_VPI_02.2026-%D1%81.pdf`, rev: "02.2026", linked_from: DIRS },
  ]),
  catalog("cat-ups", "ИБП, общий каталог", ["ups-1ph"], [
    { url: `${PDF}catalog_ups.pdf`, linked_from: "Страница ИБП" },
  ]),

  /* ---------- Руководства ---------- */
  { id: "man-vav-p", title: "ВАВ-Р, руководство по эксплуатации", type: "manual", families: ["vav-p"], standard_ref: [], revisions: [
    rev({ url: `${PDF}%D0%98%D0%BD%D1%81%D1%82%D1%80%D1%83%D0%BA%D1%86%D0%B8%D1%8F_%D0%BF%D0%BE_%D1%8D%D0%BA%D1%81%D0%BF%D0%BB%D1%83%D0%B0%D1%82%D0%B0%D1%86%D0%B8%D0%B8-%D0%92%D0%90%D0%92-%D0%A0.pdf`, linked_from: "Страница серии ВАВ-P" }),
  ] },
  { id: "man-vav-c", title: "ВАВ-С, руководство по эксплуатации", type: "manual", families: ["vav-c"], standard_ref: [], revisions: [
    rev({ url: `${PDF}instructions/%D0%98%D0%BD%D1%81%D1%82%D1%80%D1%83%D0%BA%D1%86%D0%B8%D1%8F_%D0%BF%D0%BE_%D1%8D%D0%BA%D1%81%D0%BF%D0%BB%D1%83%D0%B0%D1%82%D0%B0%D1%86%D0%B8%D0%B8_%D0%92%D0%90%D0%92-%D0%A1.pdf`, linked_from: "Страница серии ВАВ-C" }),
  ] },
  { id: "man-va55-pro-690", title: "ВА55-PRO 690 В, руководство по эксплуатации", type: "manual", families: ["va55-pro"], standard_ref: [], revisions: [
    rev({ url: `${PDF}exploitation_va55-pro_690v.pdf`, linked_from: "Страница серии ВА55-PRO" }),
  ] },

  /* ---------- Сертификаты: срок взят из имени файла ---------- */
  certificate("cert-iso-9001", "Сертификат ISO 9001-2015", [], {
    url: `${IMG}certificate-9001ak-el-up-26-06-2029.jpg`, valid_until: "2029-06-26", linked_from: "Главная",
  }, ["ISO 9001-2015"]),
  certificate("cert-lab", "Свидетельство о регистрации электролаборатории", [], {
    url: `${IMG}electrical-laboratory-ak-el-up-20-05-2029.jpg`, valid_until: "2029-05-20", linked_from: "Главная",
  }),
  certificate("lic-nuclear-design", "Лицензия на конструирование оборудования для ядерных установок", [], {
    url: `${IMG}sert/license_2028_03_29.jpg`, valid_until: "2028-03-29", linked_from: "Главная",
  }),
  certificate("lic-nuclear-make-1", "Лицензия на изготовление оборудования для ядерных установок (до 14.03.2028)", [], {
    url: `${IMG}sert/license_2028_03_14.jpg`, valid_until: "2028-03-14", linked_from: "Главная",
  }),
  certificate("lic-nuclear-make-2", "Лицензия на изготовление оборудования для ядерных установок (до 11.05.2028)", [], {
    url: `${IMG}sert/license_2028_05_11.jpg`, valid_until: "2028-05-11", linked_from: "Главная",
  }),
  certificate("cert-mccb", "Сертификат соответствия ВА55/ВА57, лист 1", MCCB_CERT_FAMILIES, {
    url: `${CERT}certificate-tr-ts-004-020-va55-va57-05751-until-2031-04-29-0001.jpg`, valid_until: "2031-04-29", linked_from: "Страница серии ВА57",
  }, ["ТР ТС 004", "ТР ТС 020"]),
  certificate("cert-mccb-annex", "Сертификат соответствия ВА55/ВА57, приложение", MCCB_CERT_FAMILIES, {
    url: `${CERT}certificate-tr-ts-004-020-va55-va57-05751-2031-04-29-page-0002.jpg`, valid_until: "2031-04-29", linked_from: "Страница серии ВА57",
  }, ["ТР ТС 004", "ТР ТС 020"]),
  certificate("decl-mccb-037", "Декларация ТР ТС 037, ВА55/ВА57", MCCB_CERT_FAMILIES, {
    url: `${CERT}declaration_tr_ts_037_3.jpg`, linked_from: "Страница серии ВА57",
  }, ["ТР ТС 037"]),
  certificate("cert-vav", "Сертификат соответствия ВАВ", ["vav-c", "vav-p"], {
    url: `${CERT}sert_vav_all.jpg`, linked_from: "Страницы серий ВАВ-C и ВАВ-P",
  }),
  certificate("decl-vav-037", "Декларация ТР ТС 037, ВАВ", ["vav-c", "vav-p"], {
    url: `${CERT}declaration_tr_ts_037_4.jpg`, linked_from: "Страницы серий ВАВ-C и ВАВ-P",
  }, ["ТР ТС 037"]),
  certificate("cert-va47", "Сертификат соответствия ВА47", ["mcb-s", "mcb-sl", "mcb-m120h", "mcd", "arp", "vdn"], {
    url: `${CERT}certificate_of_conformity_until_2031.jpg`, linked_from: "Страница ВА47",
    note: "По имени файла действует до 2031 года, день и месяц не указаны. Перечень модификаций сверьте по приложению.",
  }),
  certificate("cert-va47-fire", "Пожарный сертификат ВА47", ["mcb-s", "mcb-sl", "mcb-m120h"], {
    url: `${CERT}fire-certificate-h00176-04-02-2031.jpg`, valid_until: "2031-02-04", linked_from: "Страница ВА47",
  }),
  certificate("decl-enclosures", "Декларация соответствия TwinSet и Comfort", ["twinset", "comfort"], {
    url: `${IMG}sert/DS_004_until_17.09.2031.jpg`, valid_until: "2031-09-17", linked_from: "Страницы TwinSet и Comfort",
  }, ["ТР ТС 004"]),

  /* ---------- Опросные листы и модели ---------- */
  { id: "ol-akelcast", title: "Опросный лист на трансформаторы AKELCAST", type: "questionnaire", families: ["akelcast-ls", "akelcast-st", "akelcast-vpi"], standard_ref: [], revisions: [
    rev({ url: `${PDF}AKELCAST_questionnaire.pdf`, linked_from: "Карточки AKELCAST LS", note: "Заполненный лист принимают на trafo@ak-el.ru." }),
  ] },
  { id: "step-va47-aksol-1p", title: "ВА47 MCB-H/L Aksol AC/DC, 1P", type: "step", families: ["va47-aksol"], standard_ref: [], revisions: [
    rev({ url: "https://ak-el.ru/upload/model/%D0%92%D0%9047_MCB-H_L_AKSOL_AC_DC_1P.stp", linked_from: "Страница ВА47 Aksol" }),
  ] },
];
