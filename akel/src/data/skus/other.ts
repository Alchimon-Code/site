import { conflict, L, na, passport, val } from "@/data/attr";
import type { AttributeValue, Sku } from "@/domain/schemas";
import { NOT_SWITCHGEAR, sku } from "./build";

/* ---------- AKELCAST LS: карточки 1000/1600/2000 кВА ---------- */

type Ls = {
  kva: number; type: "ТСЛ" | "ТСЗЛ"; src: string; ip: string;
  dims: { AL: string; CU: string }; mass: { AL: number; CU: number } | number;
  p0: number; pk75: number; pk120: number; i0: number; noise: number;
};

const LS: Ls[] = [
  { kva: 1000, type: "ТСЛ", src: "web:ls-1000-tsl", ip: "IP00", dims: { AL: "1625 × 1000 × 1397", CU: "1510 × 1000 × 1308" }, mass: 2850, p0: 2.1, pk75: 9, pk120: 10, i0: 0.9, noise: 60 },
  { kva: 1000, type: "ТСЗЛ", src: "web:ls-1000-tszl", ip: "IP21, IP23, IP31, IP33", dims: { AL: "2100 × 1263 × 2018", CU: "2000 × 1263 × 1918" }, mass: { AL: 3100, CU: 2890 }, p0: 2.1, pk75: 9, pk120: 10, i0: 0.9, noise: 60 },
  { kva: 1600, type: "ТСЛ", src: "web:ls-1600-tsl", ip: "IP00", dims: { AL: "1740 × 1000 × 1617", CU: "1675 × 1000 × 1498" }, mass: 3850, p0: 2.8, pk75: 13.05, pk120: 14.5, i0: 0.8, noise: 62 },
  { kva: 2000, type: "ТСЛ", src: "web:ls-2000-tsl", ip: "IP00", dims: { AL: "1885 × 1250 × 1782", CU: "1700 × 1250 × 1601" }, mass: 4900, p0: 3.6, pk75: 16.2, pk120: 18, i0: 0.8, noise: 63 },
];

const transformers: Sku[] = LS.flatMap((t) =>
  (["AL", "CU"] as const).map((winding) => {
    const mass: AttributeValue = typeof t.mass === "number"
      ? val("Масса", t.mass, "кг", t.src, { note: "На странице одно значение без указания материала обмоток." })
      : val("Масса", t.mass[winding], "кг", t.src);
    return sku({
      sku: `AKELCAST LS ${t.kva} ${t.type} ${winding}`, sku_kind: "model",
      name: `Трансформатор сухой ${t.type} ${t.kva} кВА, обмотки ${winding === "AL" ? "алюминий" : "медь"}`,
      family: "akelcast-ls", category: "transformer", datasheet_id: "cat-akelcast-ls",
      rated_current_a: na(L.in), ...NOT_SWITCHGEAR,
      ip_rating: val(L.ip, t.ip, null, t.src),
      mounting: val(L.mount, "внутри помещения, категория 3", null, t.src, { note: "В таблице параметров перечислены также У1 и УХЛ1." }),
      specs: [
        val("Мощность", t.kva, "кВА", t.src),
        val("Напряжение ВН", "6; 10; 20; 35", "кВ", t.src),
        val("Напряжение НН", 0.4, "кВ", t.src),
        val("Схема и группа", "D/Yн-11; Y/Yн-0", null, t.src),
        val("Материал обмоток", winding, null, t.src),
        val("Потери холостого хода", t.p0, "кВт", t.src),
        val("Потери КЗ при 75 °C", t.pk75, "кВт", t.src),
        val("Потери КЗ при 120 °C", t.pk120, "кВт", t.src),
        val("Напряжение КЗ", 6, "%", t.src),
        val("Ток холостого хода", t.i0, "%", t.src),
        val("Звуковое давление", t.noise, "дБ", t.src),
        val("Габариты Д×Ш×В", t.dims[winding], "мм", t.src),
        mass,
        conflict("Нижняя температура среды, исполнение У", -40, "°C", t.src,
          [{ value: -45, source_id: t.src, where: "список особенностей на той же странице" }], { condition: "таблица параметров" }),
        val("Нагревостойкость изоляции", "F", null, t.src),
        val("Пожаробезопасность / экология", "F1 / E2", null, t.src),
        val("Стандарт", "ГОСТ Р 52719-2007, МЭК 60076-11 (ГОСТ 54827-2011)", null, t.src),
      ],
      order_notes: ["Заказ оформляют по опросному листу AKELCAST: напряжение ВН, группа соединений, кожух, вентиляция, климатическое исполнение."],
    });
  }),
);

/* ---------- MAC-AKEL ---------- */

const M = "web:mac";
type Meter = { model: string; mount: string; dims: string; link: string; input: string; cls: string };
const METERS: Meter[] = [
  { model: "MAC-AKEL 110LED-0.5S", mount: "щитовой, вырез ⌀100 мм", dims: "110 × 110 × 84,6", link: "RS-485, Modbus RTU", input: "ток 0,05–6 А, напряжение 20–452 В AC", cls: "0,5" },
  { model: "MAC-AKEL-96LCD-0.5S-E", mount: "щитовой, вырез 92×92 мм", dims: "96 × 96 × 92", link: "Ethernet RJ45, Modbus TCP, SNTP", input: "через ТТ 5 А или 1 А", cls: "0,5S" },
  { model: "MAC-AKEL-96LCD-0.5S", mount: "щитовой, вырез 92×92 мм", dims: "96 × 96 × 92", link: "Modbus RTU", input: "через ТТ 5 А или 1 А", cls: "0,5S" },
  { model: "MAC-AKEL-72LED-1S", mount: "щитовой, вырез 68×68 мм", dims: "72 × 72 × 85", link: "Modbus RTU", input: "через ТТ 5 А или 1 А", cls: "1" },
  { model: "MAC-AKEL-340-0.5S", mount: "DIN-рейка 35 мм", dims: "72 × 95 × 70", link: "", input: "прямое, 0,5–100 А", cls: "0,5" },
  { model: "MAC-AKEL-220-0.5S", mount: "DIN-рейка 35 мм", dims: "36 × 95 × 70", link: "", input: "прямое, до 80 А", cls: "0,5" },
];

const meters: Sku[] = METERS.map((m) =>
  sku({
    sku: m.model, sku_kind: "model", name: "Многофункциональный измерительный прибор", family: "mac-akel", category: "meter",
    rated_current_a: na(L.in), ...NOT_SWITCHGEAR,
    mounting: val(L.mount, m.mount, null, M),
    specs: [
      val("Габариты Ш×В×Г", m.dims, "мм", M),
      val("Подключение", m.input, null, M),
      val("Класс точности, активная энергия", m.cls, null, M),
      m.link ? val("Интерфейс", m.link, null, M) : passport("Интерфейс"),
      passport("Запись в реестре средств измерений", null, "Нужна, если прибор применяют для учёта или метрологического контроля."),
    ],
    order_notes: m.model.includes("220") ? ["На странице серии заголовок «AC-AKEL-220-0.5S», адрес страницы mac-akel-220-0.5s. Обозначение приведено по адресу."] : [],
  }, "needs_passport"),
);

export const OTHER: Sku[] = [...transformers, ...meters];
