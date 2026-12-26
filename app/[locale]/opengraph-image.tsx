// Ảnh xem trước mặc định khi chia sẻ link của trang (Facebook, X, Zalo...)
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
      eyebrow={t("Built by a student, for students", "Do sinh viên làm, cho sinh viên")}
      title={t("Use AI without being fooled by it.", "Dùng AI mà không bị AI lừa.")}
      footer={t(
        "Check your references are real with Reference Check · no-fear.dev",
        "Kiểm tra tài liệu tham khảo có thật không · no-fear.dev/vi",
      )}
    />,
    size,
  );
}
