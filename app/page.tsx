// Trang chủ: tất cả bài viết. Lọc theo chủ đề ở /topics/<chủ đề>, theo tag ở /tags/<tag>.
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { getPosts, parsePage } from "@/lib/data";
import { isCategory, type Category } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { Shelf } from "@/components/Shelf";
import { TopicChips } from "@/components/TopicChips";

// Link cũ dạng /?cat=books vẫn dùng được: chuyển sang trang chủ đề mới
const LEGACY_CATEGORIES: Record<string, Category> = { books: "reviews", ai: "ai-basics", security: "security" };

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }) {
  const { cat, page: rawPage } = await searchParams;
  if (cat) {
    const topic = isCategory(cat) ? cat : LEGACY_CATEGORIES[cat];
    permanentRedirect(topic ? `/topics/${topic}` : "/");
  }
  const page = parsePage(rawPage);
  const { items: posts, hasMore } = await getPosts({ page });

  return (
    <>
      <section className="hero">
        <div>
          <h1>Building an academic forum for everyone.</h1>
          {/* TODO: đoạn giới thiệu, đặt trong thẻ <p> ở đây */}
          <div className="ctas">
            <Link className="btn light" href="/forum">Go to the forum</Link>
          </div>
          {/* Bài "hook" nổi bật: đổi link và chữ khi có bài mới */}
          <Link className="pill" href="/posts/psychology-of-money-exam">
            Beat the competition while scrolling in bed: The Psychology of Money in the 2026 THPT exam →
          </Link>
        </div>
        <Shelf />
      </section>
      <div className="band">
        <TopicChips />
        {posts.length ? (
          <div className="grid">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        ) : (
          <div className="empty">No posts here yet.</div>
        )}
        <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? "/" : `/?page=${n}`)} />
      </div>
    </>
  );
}
