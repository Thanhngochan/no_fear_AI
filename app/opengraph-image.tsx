// Ảnh xem trước mặc định khi chia sẻ link của trang (Facebook, X, Zalo...)
import { ImageResponse } from "next/og";
import { OgCard, OG_SIZE } from "@/components/og/OgCard";

export const alt = "No Fear AI: use AI without being fooled by it";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OgCard
      eyebrow="Built by a student, for students"
      title="Use AI without being fooled by it."
      footer="Check your references are real with Reference Check · no-fear.dev"
    />,
    size,
  );
}
