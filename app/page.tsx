// Trang chủ: danh sách bài viết, lọc theo chuyên mục bằng ?cat=books|ai|security
import Link from "next/link";
import { getPosts } from "@/lib/data";
import { CATEGORIES, type Category } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { Shelf } from "@/components/Shelf";

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  // Chỉ chấp nhận giá trị nằm trong danh sách cho phép
  const category = cat && cat in CATEGORIES ? (cat as Category) : undefined;
  const posts = await getPosts(category);

  return (
    <>
      {!category ? (
        <section className="hero">
          <div>
            <h1>Building an academic forum for everyone.</h1>
            {/* Đoạn giới thiệu: chị viết sau, đặt trong thẻ <p> ở đây */}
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
      ) : null}
      <div className="band">
        <div className="tools" aria-label="Filter posts">
          <Link className={`chip${!category ? " on" : ""}`} href="/">
            All posts
          </Link>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <Link key={c} className={`chip${category === c ? " on" : ""}`} href={`/?cat=${c}`}>
              {CATEGORIES[c]}
            </Link>
          ))}
        </div>
        {posts.length ? (
          <div className="grid">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        ) : (
          <div className="empty">No posts here yet.</div>
        )}
      </div>
    </>
  );
}
