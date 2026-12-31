// Ảnh xem trước khi chia sẻ link câu đố
import { ImageResponse } from "next/og";
import { isLocale, translator } from "@/lib/i18n";
import { OgCard, OG_SIZE } from "@/components/og/OgCard";

export const alt = "No Fear AI";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = translator(isLocale(locale) ? locale : "en");
  return new ImageResponse(
    <OgCard
      eyebrow={t("Two are real, one is made up", "Hai bài có thật, một bài bịa")}
      title={t("Did chickens really judge human beauty?", "Có thật là gà biết chấm điểm nhan sắc?")}
      footer={t("Five rounds, one minute · no-fear.dev/quiz", "Năm câu, một phút · no-fear.dev/vi/quiz")}
    />,
    size,
  );
}
