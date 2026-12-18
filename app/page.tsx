// Trang chủ: ô Paper Check ở ngay đầu trang, sau đó là bài viết.
// Lọc theo chủ đề ở /topics/<chủ đề>, theo tag ở /tags/<tag>.
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { getPostCategoryCounts, getPosts, getSiteCounts, parsePage } from "@/lib/data";
import { isCategory, type Category } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { TopicChips } from "@/components/TopicChips";
import { PaperCheckForm } from "@/components/PaperCheckForm";
import { NewsletterForm } from "@/components/NewsletterForm";

// Link cũ dạng /?cat=ai vẫn dùng được: chuyển sang trang chủ đề mới
const LEGACY_CATEGORIES: Record<string, Category> = { ai: "ai-basics", security: "security" };

// Hiện khi chưa có bài nào: dẫn người mới tới những trang đã có nội dung
const STARTERS = [
  {
    href: "/start",
    title: "Getting started with AI",
    text: "What chatbots are good at, where they go wrong, and what is safe to paste into one. Every point has a source.",
    spine: "s-ai-basics",
  },
  {
    href: "/tools/paper-check",
    title: "Paper Check",
    text: "Someone quoted “a study”? Paste its DOI or title and see if it was retracted, peer-reviewed and where it was published.",
    spine: "s-research",
  },
  {
    href: "/about#how-we-verify",
    title: "How articles are checked",
    text: "Where our information comes from, how AI is used in writing, and how mistakes get corrected.",
    spine: "s-ai-learning",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }) {
  const { cat, page: rawPage } = await searchParams;
  if (cat) {
    const topic = isCategory(cat) ? cat : LEGACY_CATEGORIES[cat];
    permanentRedirect(topic ? `/topics/${topic}` : "/");
  }
  const page = parsePage(rawPage);
  const [{ items: posts, hasMore }, topicCounts, counts] = await Promise.all([
    getPosts({ page }),
    getPostCategoryCounts(),
    getSiteCounts(),
  ]);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Clear answers about AI, with sources you can check.</h1>
          {/* TODO: đoạn giới thiệu, đặt trong thẻ <p> ở đây */}
          <div className="hero-check" role="search" aria-labelledby="hc-h">
            <h2 id="hc-h">Heard about “a study”? Check it first.</h2>
            <p>
              Paste a DOI or the title of a paper. <Link href="/tools/paper-check">Paper Check</Link> tells you in plain
              English whether it was retracted, peer-reviewed, and where it was published. No sign-up needed.
            </p>
            <PaperCheckForm id="home-pc-q" />
          </div>
          <div className="ctas">
            <Link className="btn light" href="/start">New to AI? Start here</Link>
            {counts.threads ? (
              <Link className="btn onblue" href="/forum">Ask the forum</Link>
            ) : null}
          </div>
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
        {posts.length ? (
          <>
            <TopicChips counts={topicCounts} />
            <div className="grid">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 className="sub first">Where to begin</h2>
            <div className="grid">
              {STARTERS.map((s) => (
                <Link key={s.href} className="card" href={s.href}>
                  <div className={`spine ${s.spine}`} />
                  <div className="in">
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
        <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? "/" : `/?page=${n}`)} />
        <NewsletterForm source="home" />
      </div>
    </>
  );
}
