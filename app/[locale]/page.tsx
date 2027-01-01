// Trang chủ, theo thứ tự: tiêu đề, ô dán, 3 tính năng, mục "No Fear làm được gì?", bảng so sánh, 3 bước cách dùng, 3 bài hướng dẫn, vài dòng về Lucy.
// Chỉ giới thiệu tính năng đã chạy được. Web chỉ biết nguồn có tìm thấy hay không, nên không viết là "nguồn giả".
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
import { CompareTable } from "@/components/CompareTable";
import { WhatItDoes } from "@/components/WhatItDoes";
import { HowItWorks } from "@/components/HowItWorks";
import { ReferenceCheckForm } from "@/components/ReferenceCheckForm";
import { ScrollMotion } from "@/components/ScrollMotion";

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

  const features = [
    {
      href: "/tools/reference-check",
      title: t("Can the source be found?", "Tra cứu tài liệu tham khảo"),
      text: t("Looked up in three databases of books and research papers (Crossref, OpenAlex, Open Library).", "Đối chiếu từng nguồn với ba cơ sở dữ liệu sách và bài nghiên cứu (Crossref, OpenAlex, Open Library)."),
      action: t("Check my sources", "Kiểm tra nguồn"),
    },
    {
      // Cùng một ô dán với tính năng 1: dán cả bài là web so luôn trích dẫn
      href: "/tools/reference-check",
      title: t("Do citations match the list?", "Đối chiếu trích dẫn với danh mục"),
      text: t("Shows missing sources and sources you never cite.", "Chỉ ra trích dẫn chưa có trong danh mục và nguồn chưa được trích dẫn trong bài."),
      action: t("Match my citations", "Đối chiếu trích dẫn"),
    },
    {
      href: "/tools/reference-check?example=1",
      title: t("Then just copy it", "Xuất danh mục tài liệu tham khảo"),
      text: t("APA 7th, MLA 9, Harvard, or a file for Zotero.", "Theo APA 7th, MLA 9, Harvard, hoặc file .bib cho Zotero."),
      action: t("See an example", "Xem ví dụ"),
    },
  ];

  return (
    <>
      <section className="hero home-hero">
        <h1>{t("Check your sources before you hand it in", "Kiểm tra nguồn trước khi nộp bài")}</h1>
        <p className="hero-lead">
          {t("ChatGPT can give you sources that don't exist.", "ChatGPT có thể đưa nguồn không tồn tại.")}{" "}
          {/* Điện thoại bỏ câu này cho thoáng: nhãn của ô dán đã nói rồi */}
          <i className="on-wide">{t("Paste your list to see which ones need another look.", "Dán danh mục vào để xem nguồn nào cần kiểm tra lại.")} </i>
          <span>{t("Free, no sign-in needed.", "Miễn phí, không cần đăng nhập.")}</span>
        </p>
        <div className="hero-check">
          <ReferenceCheckForm />
        </div>
      </section>
      <ScrollMotion />
      <div className="band">
        <ul className="features" aria-label={t("What it does", "Tính năng")}>
          {features.map((f) => (
            <li key={f.title} data-anim="">
              {/* Cả ô là một link, bấm chỗ nào cũng được */}
              <Link className="card feature" href={f.href}>
                <h2>
                  <span className="feature-tick" aria-hidden="true">✓</span> {f.title}
                </h2>
                <p>{f.text}</p>
                <span className="feature-go">{f.action} →</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="box home-quiz" data-anim="">
          {t("Think you can spot a made-up source?", "Bạn có đoán được nguồn nào bịa không?")}{" "}
          <Link href="/quiz">{t("Play the one-minute quiz", "Chơi thử câu đố một phút")} →</Link>
        </p>
        <WhatItDoes />
        <CompareTable />
        <div className="home-how" data-anim="">
          <HowItWorks />
        </div>
        {guides.length ? (
          <section aria-labelledby="guides-h">
            <div className="fhead home-guides">
              <h2 className="sub" id="guides-h">{t("Guides", "Hướng dẫn")}</h2>
              <Link href="/guides">{t("All guides", "Xem tất cả bài")} →</Link>
            </div>
            <div className="grid" data-anim="">
              {guides.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </section>
        ) : null}
        <section className="box home-about" data-anim="" aria-labelledby="lucy-h">
          <Image src="/images/lucy.webp" alt={t("Lucy, the student who built No Fear AI", "Hân, sinh viên làm ra No Fear AI")} width={96} height={96} />
          <div>
            <h2 id="lucy-h">{t("Hi, I'm Lucy", "Chào bạn, mình là Hân")}</h2>
            <p>
              {t(
                "I'm a student. A paid chatbot once gave me wrong answers in maths and accounting in the same confident tone as the right ones, and it can make up a reference the same way. So I'm building tools that show you which sources can be found.",
                "Mình là sinh viên. Mình từng thấy một chatbot trả phí trả lời sai nhưng giọng vẫn rất tự tin, và nó cũng có thể đưa ra một trích dẫn không có thật theo đúng cách đó. Vì vậy mình làm công cụ này, để bạn biết nguồn nào tìm thấy được trước khi dùng.",
              )}
            </p>
            <Link href="/about#why">{t("Why I built this", "Vì sao No Fear AI ra đời")} →</Link>
          </div>
        </section>
      </div>
    </>
  );
}
