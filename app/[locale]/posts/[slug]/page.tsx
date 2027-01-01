// Trang chi tiết bài viết: /posts/ten-bai-viet
import { Suspense } from "react";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/data";
import { isHiddenPost } from "@/lib/featured";
import { categoryNames } from "@/lib/types";
import { localePath, translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { formatDate } from "@/lib/format";
import { Markdown } from "@/components/Markdown";
import { SourceList } from "@/components/SourceList";
import { Comments } from "@/components/Comments";
import { TagList } from "@/components/TagList";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await getLocale();
  const post = await getPost((await params).slug, locale);
  if (!post) return {};
  return {
    ...pageMeta({
      locale,
      available: post.languages,
      title: post.title,
      description: post.excerpt,
      path: `/posts/${post.slug}`,
      type: "article",
      publishedTime: post.created_at,
      modifiedTime: post.updated_at,
      image: { url: localePath(locale, `/posts/${post.slug}/opengraph-image`), alt: post.title },
    }),
    // Bài đã ẩn (lib/featured.ts): link vẫn mở được nhưng không để Google đưa lên kết quả tìm kiếm
    ...(isHiddenPost(post.slug) ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = translator(locale);
  const post = await getPost(slug, locale);
  if (!post) notFound();
  const topic = categoryNames(locale)[post.category];
  // Bài đã ẩn: chủ đề và tag của nó có thể không còn bài nào, nên quay về Guides và không link tới tag
  const hidden = isHiddenPost(post.slug);
  // Bài chưa có bản tiếng Việt: hiện bản tiếng Anh, có báo rõ, và lang="en" để máy đọc màn hình đọc đúng giọng
  const untranslated = locale === "vi" && !post.translation;

  return (
    <div className="band">
      <article>
        <Link className="back" href={hidden ? "/guides" : `/topics/${post.category}`}>
          ← {hidden ? t("Guides", "Hướng dẫn") : topic}
        </Link>
        <div className="meta">
          {hidden ? (
            <span className={`tag t-${post.category}`}>{topic}</span>
          ) : (
            <Link className={`tag t-${post.category}`} href={`/topics/${post.category}`}>
              {topic}
            </Link>
          )}
          <span>{t("Published", "Đăng ngày")} {formatDate(post.created_at, false, locale)}</span>
          <span>{t("Updated", "Cập nhật")} {formatDate(post.updated_at, false, locale)}</span>
          <span>{t(`${post.read_mins} min read`, `${post.read_mins} phút đọc`)}</span>
          <span>{t(`${post.sources.length} ${post.sources.length === 1 ? "source" : "sources"}`, `${post.sources.length} nguồn`)}</span>
        </div>
        {untranslated ? (
          <p className="box pc-note tr-note">Bài này chưa có bản tiếng Việt, nên đang hiện bản tiếng Anh.</p>
        ) : post.translation === "draft" ? (
          <p className="box pc-note tr-note">Bản dịch nháp: chỉ quản trị viên thấy. Người đọc đang thấy bản tiếng Anh.</p>
        ) : null}
        <div lang={untranslated ? "en" : undefined}>
          <h1>{post.title}</h1>
          <Markdown locale={locale}>{post.body}</Markdown>
        </div>
        <SourceList sources={post.sources ?? []} updatedAt={post.updated_at} />
        <TagList tags={post.tags ?? []} linked={!hidden} />
        {/* Bài hiện trước, bình luận tới sau */}
        <Suspense fallback={null}>
          <Comments postId={post.id} slug={post.slug} />
        </Suspense>
      </article>
    </div>
  );
}
