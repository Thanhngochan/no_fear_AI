// Trang một chủ đề: /topics/ai-basics. Gồm bài viết + tài liệu trong Thư viện cùng chủ đề.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLibraryItems, getPostCategoryCounts, getPosts, parsePage } from "@/lib/data";
import { CATEGORIES, CATEGORY_BLURBS, isCategory } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { LibraryCard } from "@/components/LibraryCard";
import { TopicChips } from "@/components/TopicChips";

type Props = { params: Promise<{ topic: string }>; searchParams?: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  return isCategory(topic)
    ? pageMeta({ title: CATEGORIES[topic], description: CATEGORY_BLURBS[topic], path: `/topics/${topic}` })
    : {};
}

export default async function TopicPage({ params, searchParams }: Props) {
  const { topic } = await params;
  // Chỉ chấp nhận chủ đề nằm trong danh sách cố định
  if (!isCategory(topic)) notFound();
  const page = parsePage((await searchParams)?.page);
  const [{ items: posts, hasMore }, items, counts] = await Promise.all([
    getPosts({ category: topic, page }),
    // Thư viện chỉ hiện ở trang đầu
    page === 1 ? getLibraryItems({ category: topic }) : Promise.resolve([]),
    getPostCategoryCounts(),
  ]);

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{CATEGORIES[topic]}</h1>
          <p className="meta">{CATEGORY_BLURBS[topic]}</p>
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
          Articles on this topic are being written and source-checked. Meanwhile, read{" "}
          <Link href="/start">Getting started with AI</Link> or try <Link href="/tools/paper-check">Paper Check</Link>.
        </div>
      )}
      <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? `/topics/${topic}` : `/topics/${topic}?page=${n}`)} />
      {items.length ? (
        <>
          <h2 className="sub">
            From the <Link href={`/library?topic=${topic}`}>library</Link>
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
