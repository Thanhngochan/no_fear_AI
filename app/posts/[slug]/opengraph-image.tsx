// Ảnh xem trước riêng cho từng bài viết: tên bài + chủ đề
import { ImageResponse } from "next/og";
import { getPost } from "@/lib/data";
import { CATEGORIES } from "@/lib/types";
import { OgCard, OG_SIZE } from "@/components/og/OgCard";

export const alt = "No Fear AI article";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  return new ImageResponse(
    <OgCard
      eyebrow={post ? CATEGORIES[post.category] : "No Fear AI"}
      title={post?.title ?? "Clear answers about AI, with sources you can check."}
      footer={post ? `${post.sources.length} ${post.sources.length === 1 ? "source" : "sources"} you can check · no-fear.dev` : "no-fear.dev"}
    />,
    size,
  );
}
