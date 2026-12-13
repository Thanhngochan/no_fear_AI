// Trang một chủ đề: /topics/ai-basics. Gồm bài viết + tài liệu trong Thư viện cùng chủ đề.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLibraryItems, getPosts } from "@/lib/data";
import { CATEGORIES, CATEGORY_BLURBS, isCategory } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { LibraryCard } from "@/components/LibraryCard";
import { TopicChips } from "@/components/TopicChips";

type Props = { params: Promise<{ topic: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  return isCategory(topic) ? { title: CATEGORIES[topic], description: CATEGORY_BLURBS[topic] } : {};
}

export default async function TopicPage({ params }: Props) {
  const { topic } = await params;
  // Chỉ chấp nhận chủ đề nằm trong danh sách cố định
  if (!isCategory(topic)) notFound();
  const [posts, items] = await Promise.all([getPosts({ category: topic }), getLibraryItems({ category: topic })]);

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{CATEGORIES[topic]}</h1>
          <p className="meta">{CATEGORY_BLURBS[topic]}</p>
        </div>
      </div>
      <TopicChips active={topic} />
      {posts.length ? (
        <div className="grid">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      ) : (
        <div className="empty">No posts in this topic yet.</div>
      )}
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
