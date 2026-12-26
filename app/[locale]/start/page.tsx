// Trang "Start here": hướng dẫn ngắn cho người mới dùng AI. Mọi ý quan trọng đều có nguồn ở cuối trang.
// Sửa nội dung: sửa content-en.tsx và content-vi.tsx, rồi đổi UPDATED thành ngày sửa.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import type { Source } from "@/lib/types";
import { SourceList } from "@/components/SourceList";
import { StartEn } from "./content-en";
import { StartVi } from "./content-vi";

const UPDATED = "2026-12-16T00:00:00Z";

const SOURCES: Source[] = [
  {
    title: "NIST AI 600-1: Artificial Intelligence Risk Management Framework, Generative AI Profile (2024)",
    url: "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence",
  },
  {
    title: "APA Style blog: How to cite ChatGPT (McAdoo, 2023, updated 2025)",
    url: "https://apastyle.apa.org/blog/how-to-cite-chatgpt",
  },
  {
    title: "Google: Gemini Apps Privacy Hub",
    url: "https://support.google.com/gemini/answer/13594961?hl=en",
  },
  {
    title: "US Federal Trade Commission: Scammers use AI to enhance their family emergency schemes (2023)",
    url: "https://consumer.ftc.gov/consumer-alerts/2023/03/scammers-use-ai-enhance-their-family-emergency-schemes",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("Getting started with AI", "Bắt đầu với AI"),
    description: t(
      "What AI chatbots actually do, why they can be confidently wrong, and five habits for using them safely at school and at work.",
      "Chatbot AI thật ra làm gì, vì sao nó sai mà vẫn tự tin, và năm thói quen để dùng AI an toàn khi đi học và đi làm.",
    ),
    path: "/start",
  });
}

export default async function StartPage() {
  const sources = <SourceList sources={SOURCES} updatedAt={UPDATED} />;
  return (await getLocale()) === "vi" ? <StartVi sources={sources} /> : <StartEn sources={sources} />;
}
