// Trang chủ: ô kiểm tra trích dẫn nằm trên cùng, dưới đó là 3 bài liên quan và vài dòng về Lucy.
// Tất cả bài viết ở /guides. Đổi bài nổi bật: lib/featured.ts.
import Link from "@/components/SiteLink";
import Image from "next/image";
import { permanentRedirect } from "next/navigation";
import { localePath, translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getFeaturedPosts } from "@/lib/data";
import { HOME_GUIDES } from "@/lib/featured";
import { isCategory, type Category } from "@/lib/types";
import { PostCard } from "@/components/PostCard";
import { ReferenceCheckForm } from "@/components/ReferenceCheckForm";

// Ô kiểm tra chạy ngay trên trang chủ: một danh sách 25 trích dẫn cần tới 60 giây (giống /tools/reference-check)
export const maxDuration = 60;

// Link cũ dạng /?cat=ai vẫn dùng được: chuyển sang trang chủ đề mới
const LEGACY_CATEGORIES: Record<string, Category> = { ai: "ai-basics", security: "security" };

export default async function Home({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  if (cat) {
    const topic = isCategory(cat) ? cat : LEGACY_CATEGORIES[cat];
    permanentRedirect(localePath(locale, topic ? `/topics/${topic}` : "/"));
  }
  const guides = await getFeaturedPosts(HOME_GUIDES, locale);

  return (
    <>
      <section className="hero">
        <h1>{t("Use AI without being fooled by it.", "Dùng AI mà không bị AI lừa.")}</h1>
        <div className="hero-check" role="search" aria-labelledby="hc-h">
          <h2 id="hc-h">{t("Did a chatbot write your references? Check they're real.", "Chatbot viết tài liệu tham khảo cho bạn? Kiểm tra xem có thật không.")}</h2>
          <p>
            {t(
              <>
                Paste the list. <Link href="/tools/reference-check">Reference Check</Link> shows which sources exist, which
                were retracted, and which can&apos;t be found and may be made up. No sign-up needed.
              </>,
              <>
                Dán danh sách vào đây. <Link href="/tools/reference-check">Công cụ kiểm tra trích dẫn</Link> cho biết nguồn
                nào có thật, nguồn nào đã bị rút lại, nguồn nào không tìm thấy và có thể là bịa. Không cần đăng ký.
              </>,
            )}
          </p>
          <ReferenceCheckForm />
          <p className="hc-alt">
            {t("Checking a single study? Use", "Chỉ cần kiểm tra một nghiên cứu? Dùng")}{" "}
            <Link href="/tools/paper-check">{t("Paper Check", "Kiểm tra bài nghiên cứu")}</Link>.
          </p>
          <p className="hc-alt">
            {t(
              <>
                Do the citations in your text match your list? <Link href="/tools/citation-match">Citation Match</Link> finds
                the gaps. Your text stays in your browser.
              </>,
              <>
                Trích dẫn trong bài đã khớp với danh sách nguồn chưa? Dùng{" "}
                <Link href="/tools/citation-match">So trích dẫn với danh sách nguồn</Link>. Bài viết không rời khỏi trình
                duyệt của bạn.
              </>,
            )}
          </p>
        </div>
      </section>
      <div className="band">
        {guides.length ? (
          <section aria-labelledby="guides-h">
            <div className="fhead">
              <h2 className="sub first" id="guides-h">{t("Before you hand it in", "Trước khi nộp bài")}</h2>
              <Link href="/guides">{t("All guides", "Xem tất cả bài")} →</Link>
            </div>
            <div className="grid">
              {guides.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </section>
        ) : null}
        <section className="box home-about" aria-labelledby="lucy-h">
          <Image src="/images/lucy.webp" alt={t("Lucy, the student who built No Fear AI", "Hân, sinh viên làm ra No Fear AI")} width={96} height={96} />
          <div>
            <h2 id="lucy-h">{t("Hi, I'm Lucy", "Chào bạn, mình là Hân")}</h2>
            <p>
              {t(
                "I'm a student, and I've seen a paid chatbot give me wrong answers in maths and accounting in the same confident tone as the right ones. It can make up a reference the same way. I know the worry of losing marks over one, and a researcher has a published paper to worry about. So I'm building tools for both: paste your references and see which ones are real.",
                "Mình là sinh viên, và mình đã từng thấy một chatbot trả phí đưa đáp án sai môn toán và kế toán bằng đúng cái giọng tự tin như lúc nó trả lời đúng. Nó cũng có thể bịa ra một trích dẫn y như vậy. Mình hiểu nỗi lo mất điểm vì chuyện đó, còn người làm nghiên cứu thì lo cho cả bài báo mang tên mình. Nên mình đang làm công cụ cho cả hai: dán danh sách tài liệu vào và xem nguồn nào có thật.",
              )}
            </p>
            <Link href="/about#why">{t("Why I built this", "Vì sao mình làm trang này")} →</Link>
          </div>
        </section>
      </div>
    </>
  );
}
