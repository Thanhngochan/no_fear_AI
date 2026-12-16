// Trang chủ: tất cả bài viết. Lọc theo chủ đề ở /topics/<chủ đề>, theo tag ở /tags/<tag>.
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { getPosts, parsePage } from "@/lib/data";
import { isCategory, type Category } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { TopicChips } from "@/components/TopicChips";

// Link cũ dạng /?cat=ai vẫn dùng được: chuyển sang trang chủ đề mới
const LEGACY_CATEGORIES: Record<string, Category> = { ai: "ai-basics", security: "security" };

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
          <h1>Clear answers about AI, with sources you can check.</h1>
          {/* TODO: đoạn giới thiệu, đặt trong thẻ <p> ở đây */}
          <div className="ctas">
            <Link className="btn light" href="/start">New to AI? Start here</Link>
            <Link className="btn onblue" href="/forum">Ask the forum</Link>
          </div>
          <Link className="pill" href="/tools/paper-check">
            Not sure a study is real? Check it with Paper Check →
          </Link>
        </div>
        <aside className="promise" aria-labelledby="promise-h">
          <h2 id="promise-h">Every article here</h2>
          <ul>
            <li>lists its sources, so you can read the original yourself</li>
            <li>shows when it was last updated, because AI changes fast</li>
            <li>says plainly when something is uncertain or still being tested</li>
          </ul>
          <Link href="/about">How articles are checked →</Link>
        </aside>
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
          <div className="empty">
            New articles are on the way. Meanwhile, read <Link href="/start">Getting started with AI</Link>.
          </div>
        )}
        <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? "/" : `/?page=${n}`)} />
      </div>
    </>
  );
}
