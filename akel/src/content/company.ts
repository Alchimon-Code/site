/** Сведения о компании. Технические параметры изделий здесь не размещают, они живут в src/data. */
export const COMPANY = {
  name: "АКЭЛ",
  site: "https://ak-el.ru",
  phones: [
    { text: "+7 (495) 128-02-54", href: "tel:+74951280254" },
    { text: "+7 (495) 781-59-53", href: "tel:+74957815953" },
  ],
  hours: "Пн–Пт, 09:00–18:00",
  address: "108820, Москва, п. Завода Мосрентген, ул. Героя России Соломатина, двлд. 6, к. 10, этаж 1, офис 110",
  emails: [
    { topic: "Общие вопросы", address: "inf@ak-el.ru" },
    { topic: "Выключатели и шкафы", address: "ak-el@ak-el.ru" },
    { topic: "Трансформаторы", address: "trafo@ak-el.ru" },
    { topic: "ИБП и батареи", address: "ups@ak-el.ru" },
  ],
} as const;

export const GENERAL_EMAIL = COMPANY.emails[0].address;
