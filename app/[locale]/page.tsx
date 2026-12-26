// Trang chủ: lời hứa (lấy từ /about) là câu đầu tiên, ngay dưới là ô Reference Check, sau đó là bài viết.
// Lọc theo chủ đề ở /topics/<chủ đề>, theo tag ở /tags/<tag>.
import Link from "@/components/SiteLink";
import Image from "next/image";
import { permanentRedirect } from "next/navigation";
import { localePath, translator, type Translate } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getPostCategoryCounts, getPosts, getSiteCounts, parsePage } from "@/lib/data";
import { isCategory, type Category } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { TopicChips } from "@/components/TopicChips";
import { ReferenceCheckForm } from "@/components/ReferenceCheckForm";
import { NewsletterForm } from "@/components/NewsletterForm";

// Link cũ dạng /?cat=ai vẫn dùng được: chuyển sang trang chủ đề mới
// Ô Reference Check chạy ngay trên trang chủ: một danh sách 25 trích dẫn cần tới 60 giây (giống /tools/reference-check)
export const maxDuration = 60;

const LEGACY_CATEGORIES: Record<string, Category> = { ai: "ai-basics", security: "security" };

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
    href: "/tools/paper-check",
    title: t("Paper Check", "Kiểm tra bài nghiên cứu"),
    text: t(
      "Someone quoted “a study”? Paste its DOI or title and see if it was retracted, peer-reviewed and where it was published.",
      "Ai đó dẫn “một nghiên cứu”? Dán DOI hoặc tên bài để xem bài có bị rút lại không, đã bình duyệt chưa và đăng ở đâu.",
    ),
    spine: "s-research",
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

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }) {
  const { cat, page: rawPage } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  if (cat) {
    const topic = isCategory(cat) ? cat : LEGACY_CATEGORIES[cat];
    permanentRedirect(localePath(locale, topic ? `/topics/${topic}` : "/"));
  }
  const page = parsePage(rawPage);
  const [{ items: posts, hasMore }, topicCounts, counts] = await Promise.all([
    getPosts({ page, locale }),
    getPostCategoryCounts(),
    getSiteCounts(),
  ]);

  return (
    <>
      <section className="hero">
        <div>
          <h1>{t("Use AI without being fooled by it.", "Dùng AI mà không bị AI lừa.")}</h1>
          <p>
            {t(
              "Built by a student, for students and working people. Start with the worry students know best: a reference list from a chatbot where some of the sources don't exist.",
              "Do một sinh viên làm ra, dành cho sinh viên và người đi làm. Bắt đầu từ nỗi lo sinh viên nào cũng hiểu: danh sách tài liệu tham khảo do chatbot viết, trong đó có nguồn không hề tồn tại.",
            )}
          </p>
          <Link className="hi-lucy" href="/about#why">
            <Image src="/images/lucy.webp" alt="" width={44} height={44} priority />
            <span>
              {t("Hi, I'm Lucy", "Chào bạn, mình là Lucy")} <span aria-hidden="true">→</span>
            </span>
          </Link>
          <div className="hero-check" role="search" aria-labelledby="hc-h">
            <h2 id="hc-h">{t("Did a chatbot write your references? Check they're real.", "Chatbot viết tài liệu tham khảo cho bạn? Kiểm tra xem có thật không.")}</h2>
            <p>
              {t(
                <>
                  Paste the list. <Link href="/tools/reference-check">Reference Check</Link> looks up each reference and
                  shows which ones exist, which were retracted, and which can&apos;t be found and may be made up. No
                  sign-up needed.
                </>,
                <>
                  Dán danh sách vào đây. <Link href="/tools/reference-check">Công cụ kiểm tra trích dẫn</Link> sẽ tra từng
                  nguồn và cho biết nguồn nào có thật, nguồn nào đã bị rút lại, nguồn nào không tìm thấy và có thể là bịa.
                  Không cần đăng ký.
                </>,
              )}
            </p>
            <ReferenceCheckForm />
            <p className="hc-alt">
              {t("Checking a single study? Use", "Chỉ cần kiểm tra một nghiên cứu? Dùng")}{" "}
              <Link href="/tools/paper-check">{t("Paper Check", "Kiểm tra bài nghiên cứu")}</Link>.
            </p>
          </div>
          <div className="ctas">
            <Link className="btn onnavy" href="/start">{t("New to AI? Start here", "Mới dùng AI? Bắt đầu ở đây")}</Link>
            {counts.threads ? (
              <Link className="btn onnavy" href="/forum">{t("Ask the forum", "Hỏi trên diễn đàn")}</Link>
            ) : null}
          </div>
        </div>
        <aside className="promise" aria-labelledby="promise-h">
          <h2 id="promise-h">{t("Every article here", "Mỗi bài viết ở đây")}</h2>
          <ul>
            <li>{t("lists its sources, so you can read the original yourself", "ghi rõ nguồn để bạn tự đọc bản gốc")}</li>
            <li>{t("shows when it was last updated, because AI changes fast", "ghi ngày cập nhật, vì AI thay đổi rất nhanh")}</li>
            <li>
              {t(
                "says plainly when something is uncertain or still being tested",
                "nói thẳng khi điều gì còn chưa chắc chắn hoặc đang được kiểm chứng",
              )}
            </li>
          </ul>
          <Link href="/about">{t("How articles are checked", "Bài viết được kiểm chứng thế nào")} →</Link>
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
            <h2 className="sub first">{t("Where to begin", "Bắt đầu từ đâu")}</h2>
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
          </>
        )}
        <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? "/" : `/?page=${n}`)} />
        <NewsletterForm source="home" />
      </div>
    </>
  );
}
