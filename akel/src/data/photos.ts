/** Фотографии серий с сайта производителя. Снимок относится к серии, а не к отдельному коду. */
export type Photo = { src: string; width: number; height: number; page: string };

const SITE = "https://ak-el.ru/";
const p = (slug: string, width: number, height: number, page: string): Photo => ({ src: `/products/${slug}.webp`, width, height, page: SITE + page });

/** Для серий, которых здесь нет, пригодного снимка в открытом доступе не нашлось. */
export const PHOTOS: Partial<Record<string, Photo>> = {
  "vav-c": p("vav-c", 292, 402, "katalog/vav_c.php"),
  "vav-p": p("vav-p", 395, 318, "katalog/vav-p/"),
  "vav-m": p("vav-m", 339, 363, "katalog/vav-medium/"),
  "vav-dc": p("vav-dc", 338, 416, "katalog/vav-dc/"),
  "va57": p("va57", 534, 635, "katalog/"),
  "va57-aksol-nr": p("va57-aksol-nr", 464, 629, "katalog/"),
  "va55": p("va55", 381, 586, "katalog/"),
  "va55-pro": p("va55-pro", 398, 621, "katalog/"),
  "mcb-sl": p("mcb-sl", 162, 160, "katalog/va_47.php"),
  "mcb-nhl": p("mcb-nhl", 284, 280, "katalog/va-47/va-47-modul/"),
  "va47-aksol": p("va47-aksol", 129, 140, "katalog/va_47.php"),
  "hbsol": p("hbsol", 329, 398, "katalog/va-47/va-47-hbsol/"),
  "vn-is-aksol": p("vn-is-aksol", 111, 123, "katalog/bh-is-aksol/"),
  "akset": p("akset", 562, 519, "katalog/"),
  "comfort": p("comfort", 346, 585, "katalog/"),
  "akelcast-ls": p("akelcast-ls", 365, 318, "katalog/dry_transformers/ls/2500/tsl/"),
  "akelcast-st": p("akelcast-st", 266, 290, "katalog/dry_transformers.php"),
  "akelcast-vpi": p("akelcast-vpi", 119, 135, "katalog/dry_transformers_new3.php"),
  "mac-akel": p("mac-akel", 557, 580, "katalog/"),
  "ups-1ph": p("ups-1ph", 168, 50, "katalog/power-supply/c711/c711/"),
};
