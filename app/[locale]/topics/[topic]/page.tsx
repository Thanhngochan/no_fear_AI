// Trang một chủ đề: /topics/ai-basics. Gồm bài viết + tài liệu trong Thư viện cùng chủ đề.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { notFound } from "next/navigation";
import { getLibraryItems, getPostCategoryCounts, getPosts, parsePage } from "@/lib/data";
import { categoryBlurbs, categoryNames, isCategory } from "@/lib/types";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { LibraryCard } from "@/components/LibraryCard";
import { TopicChips } from "@/components/TopicChips";

type Props = { params: Promise<{ topic: string }>; searchParams?: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const locale = await getLocale();
  return isCategory(topic)
    ? pageMeta({
        locale,
        title: categoryNames(locale)[topic],
        description: categoryBlurbs(locale)[topic],
        path: `/topics/${topic}`,
      })
    : {};
}

export default async function TopicPage({ params, searchParams }: Props) {
  const { topic } = await params;
  // Chỉ chấp nhận chủ đề nằm trong danh sách cố định
  if (!isCategory(topic)) notFound();
  const locale = await getLocale();
  const t = translator(locale);
  const page = parsePage((await searchParams)?.page);
  const [{ items: posts, hasMore }, items, counts] = await Promise.all([
    getPosts({ category: topic, page, locale }),
    // Thư viện chỉ hiện ở trang đầu
    page === 1 ? getLibraryItems({ category: topic }) : Promise.resolve([]),
    getPostCategoryCounts(),
  ]);

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{categoryNames(locale)[topic]}</h1>
          <p className="meta">{categoryBlurbs(locale)[topic]}</p>
        </div>
      </div>
      <TopicChips active={topic} counts={counts} />
      {posts.length ? (
        <div className="grid">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          {t(
            <>
              Articles on this topic are being written and source-checked. Meanwhile, read{" "}
              <Link href="/start">Getting started with AI</Link> or try <Link href="/tools/paper-check">Paper Check</Link>.
            </>,
            <>
              Bài về chủ đề này đang được viết và kiểm chứng nguồn. Trong lúc chờ, bạn đọc{" "}
              <Link href="/start">Bắt đầu với AI</Link> hoặc thử{" "}
              <Link href="/tools/paper-check">Kiểm tra bài nghiên cứu</Link> nhé.
            </>,
          )}
        </div>
      )}
      <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? `/topics/${topic}` : `/topics/${topic}?page=${n}`)} />
      {items.length ? (
        <>
          <h2 className="sub">
            {t("From the", "Từ")} <Link href={`/library?topic=${topic}`}>{t("library", "thư viện")}</Link>
          </h2>
          <div className="libs">
            {items.map((i) => (
              <LibraryCard key={i.id} item={i} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
