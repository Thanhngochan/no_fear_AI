// Ngôn ngữ của trang đang mở, dùng trong Server Component (không cần truyền qua props).
import { locale as rootLocale } from "next/root-params";
import { isLocale, translator, type Locale, type Translate } from "@/lib/i18n";

export async function getLocale(): Promise<Locale> {
  const value = await rootLocale();
  return isLocale(value) ? value : "en";
}

export async function getT(): Promise<Translate> {
  return translator(await getLocale());
}
