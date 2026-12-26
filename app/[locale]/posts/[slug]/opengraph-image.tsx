// Ảnh xem trước riêng cho từng bài viết: tên bài + chủ đề
import { ImageResponse } from "next/og";
import { getPost } from "@/lib/data";
import { categoryNames } from "@/lib/types";
import { isLocale, translator } from "@/lib/i18n";
import { OgCard, OG_SIZE } from "@/components/og/OgCard";

export const alt = "No Fear AI article";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  const locale = isLocale(raw) ? raw : "en";
  const t = translator(locale);
  const post = await getPost(slug, locale);
  return new ImageResponse(
    <OgCard
      eyebrow={post ? categoryNames(locale)[post.category] : "No Fear AI"}
      title={post?.title ?? t("Clear answers about AI, with sources you can check.", "Giải đáp về AI, có nguồn để bạn tự kiểm tra.")}
      footer={
        post
          ? t(
              `${post.sources.length} ${post.sources.length === 1 ? "source" : "sources"} you can check · no-fear.dev`,
              `${post.sources.length} nguồn để bạn tự kiểm tra · no-fear.dev/vi`,
            )
          : "no-fear.dev"
      }
    />,
    size,
  );
}
