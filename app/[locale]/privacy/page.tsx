import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getLocale } from "@/lib/i18n-server";
import { PrivacyEn } from "./content-en";
import { PrivacyVi } from "./content-vi";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta({ locale, title: locale === "vi" ? "Chính sách riêng tư" : "Privacy policy", path: "/privacy" });
}

// TODO: bản nháp, chỉnh cho đúng thực tế trước khi chạy thật.
export default async function Privacy() {
  return (await getLocale()) === "vi" ? <PrivacyVi /> : <PrivacyEn />;
}
