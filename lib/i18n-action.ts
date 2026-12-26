// Ngôn ngữ của người gửi form, dùng trong Server Action (next/root-params không chạy được ở đó).
// proxy.ts đặt header này cho mọi request dựa trên địa chỉ trang.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_HEADER, LOCALES, translator, type Locale } from "@/lib/i18n";

export async function getActionLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER);
  return isLocale(value) ? value : "en";
}

export async function getActionT() {
  return translator(await getActionLocale());
}

// Làm mới một trang ở cả hai ngôn ngữ. Next.js cần đường dẫn bên trong (/en/..., /vi/...).
export function revalidateBoth(path: string, type?: "layout" | "page") {
  for (const l of LOCALES) revalidatePath(path === "/" ? `/${l}` : `/${l}${path}`, type);
}
