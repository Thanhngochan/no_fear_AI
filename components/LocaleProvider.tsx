"use client";
// Cho Client Component biết trang đang ở ngôn ngữ nào. Layout đặt giá trị một lần cho cả trang.
import { createContext, useContext } from "react";
import { translator, type Locale, type Translate } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useT(): Translate {
  return translator(useLocale());
}
