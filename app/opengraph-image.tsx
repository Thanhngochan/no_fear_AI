// Ảnh xem trước mặc định khi chia sẻ link của trang (Facebook, X, Zalo...)
import { ImageResponse } from "next/og";
import { OgCard, OG_SIZE } from "@/components/og/OgCard";

export const alt = "No Fear AI: clear answers about AI, with sources you can check";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OgCard
      eyebrow="For students and working people"
      title="Clear answers about AI, with sources you can check."
      footer="Check if a study is real with Paper Check · no-fear.dev"
    />,
    size,
  );
}
