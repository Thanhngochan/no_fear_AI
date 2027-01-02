// Ảnh xem trước khi chia sẻ link trang luận văn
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
      eyebrow={t("For essays, reports and theses", "Phông chữ, lề, bảng hình, trích dẫn")}
      title={t("Check your essay before you hand it in", "Soát luận văn trước khi ra hội\u00a0đồng")}
      footer={t("Free, your file stays on your device · no-fear.dev", "Miễn phí, file không rời khỏi máy bạn · no-fear.dev/vi")}
    />,
    size,
  );
}
