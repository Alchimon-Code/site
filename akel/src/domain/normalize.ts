/**
 * Кириллические буквы, неотличимые на вид от латинских. В каталогах АКЭЛ один и тот же аппарат
 * записан и как «ВАВ-С16-70», и как «BAB-C16-70», поэтому сравнивать коды посимвольно нельзя.
 */
const HOMOGLYPHS: Record<string, string> = {
  А: "A", В: "B", С: "C", Е: "E", Н: "H", К: "K", М: "M", О: "O", Р: "P", Т: "T", Х: "X", У: "Y",
};

const fold = (ch: string) => HOMOGLYPHS[ch] ?? ch;

/** Ключ сравнения кода: регистр, раскладка, пробелы и разделители не учитываются. */
export function normalizeCode(input: string): string {
  return Array.from(input.normalize("NFKC").toUpperCase())
    .map(fold)
    .filter((ch) => /[\p{L}\p{N}]/u.test(ch))
    .join("");
}

/** То же для текстового поиска, но слова остаются раздельными. */
export function normalizeWords(input: string): string[] {
  return input
    .normalize("NFKC")
    .toUpperCase()
    .replace(/Ё/g, "Е")
    .split(/\s+/)
    .map(normalizeCode)
    .filter(Boolean);
}

/** Возвращает хвост исходной строки после кода, нормализованная форма которого равна prefix. */
export function tailAfter(input: string, prefix: string): string {
  const chars = Array.from(input);
  let taken = "";
  for (let i = 0; i < chars.length; i++) {
    if (taken === prefix) return chars.slice(i).join("").trim();
    taken += normalizeCode(chars[i] ?? "");
  }
  return "";
}

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

export function toId(sku: string): string {
  return Array.from(sku.toLowerCase())
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
