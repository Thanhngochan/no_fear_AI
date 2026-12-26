import type { Locale } from "@/lib/i18n";

// en: "16 Dec 2026", vi: "16/12/2026"
export function formatDate(iso: string, withTime = false, locale: Locale = "en") {
  return new Date(iso).toLocaleString(locale === "vi" ? "vi-VN" : "en-GB", {
    day: "numeric",
    month: locale === "vi" ? "numeric" : "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Ho_Chi_Minh",
  });
}
