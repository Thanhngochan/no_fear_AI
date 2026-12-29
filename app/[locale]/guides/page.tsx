// Trang Guides: tất cả bài viết đang hiện (bài đã ẩn: HIDDEN_SLUGS trong lib/featured.ts). Các bài nổi bật (lib/featured.ts) đứng đầu trang 1.
// Lọc theo chủ đề ở /topics/<chủ đề>, theo tag ở /tags/<tag>.
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { getFeaturedPosts, getPostCategoryCounts, getPosts, parsePage } from "@/lib/data";
import { translator, type Translate } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/seo";
import { FEATURED_SLUGS } from "@/lib/featured";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { TopicChips } from "@/components/TopicChips";
import { NewsletterForm } from "@/components/NewsletterForm";

const INTRO = {
  en: "Plain answers about checking sources and using AI for study. Every guide lists its sources and the date it was last updated.",
  vi: "Giải đáp dễ hiểu về việc kiểm tra nguồn và dùng AI khi học. Bài nào cũng ghi nguồn và ngày cập nhật lần cuối.",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta({ locale, title: locale === "vi" ? "Hướng dẫn" : "Guides", description: INTRO[locale], path: "/guides" });
}

// Hiện khi chưa có bài nào: dẫn người mới tới những trang đã có nội dung
const starters = (t: Translate) => [
  {
    href: "/start",
    title: t("Getting started with AI", "Bắt đầu với AI"),
    text: t(
      "What chatbots are good at, where they go wrong, and what is safe to paste into one. Every point has a source.",
      "Chatbot giỏi việc gì, hay sai ở đâu, và có thể dán gì vào đó một cách an toàn. Ý nào cũng có nguồn.",
    ),
    spine: "s-ai-basics",
  },
  {
    href: "/about#how-we-verify",
    title: t("How articles are checked", "Bài viết được kiểm chứng thế nào"),
    text: t(
      "Where our information comes from, how AI is used in writing, and how mistakes get corrected.",
      "Thông tin lấy từ đâu, AI được dùng ra sao khi viết bài, và chỗ sai được sửa thế nào.",
    ),
    spine: "s-ai-learning",
  },
];

export default async function GuidesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = parsePage((await searchParams).page);
  const locale = await getLocale();
  const t = translator(locale);
  const [featured, { items, hasMore }, topicCounts] = await Promise.all([
    getFeaturedPosts(FEATURED_SLUGS.length, locale),
    getPosts({ page, locale }),
    getPostCategoryCounts(),
  ]);
  const shownFirst = new Set(featured.map((p) => p.id));
  const others = items.filter((p) => !shownFirst.has(p.id));

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{t("Guides", "Hướng dẫn")}</h1>
          <p className="meta">{INTRO[locale]}</p>
        </div>
        <Link className="btn ghost" href="/start">{t("New to AI? Start here", "Mới dùng AI? Bắt đầu ở đây")}</Link>
      </div>
      <TopicChips counts={topicCounts} />

      {featured.length && page === 1 ? (
        <>
          <h2 className="sub first">{t("Start with these", "Nên đọc trước")}</h2>
          <div className="grid">
            {featured.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </>
      ) : null}

      {others.length ? (
        <>
          <h2 className="sub">{t("More guides", "Các bài khác")}</h2>
          <div className="grid">
            {others.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </>
      ) : null}

      {!featured.length && !others.length ? (
        <div className="grid">
          {starters(t).map((s) => (
            <Link key={s.href} className="card" href={s.href}>
              <div className={`spine ${s.spine}`} />
              <div className="in">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? "/guides" : `/guides?page=${n}`)} />
      <p>
        <Link href="/topics">{t("All topics and tags", "Mọi chủ đề và tag")} →</Link>
      </p>
      <NewsletterForm source="guides" />
    </div>
  );
}
