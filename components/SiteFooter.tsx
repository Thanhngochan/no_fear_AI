"use client";
// Cuối mỗi trang: ảnh và lời chào của Lucy, LinkedIn và Facebook ngay cạnh (Lucy, 2027-01-01), rồi danh sách trang.
// Trang chủ hiện trọn lời giới thiệu, các trang khác chỉ một câu. Cột công cụ lấy từ menu chung trong app/[locale]/layout.tsx.
import Image from "next/image";
import Link from "@/components/SiteLink";
import { useT } from "@/components/LocaleProvider";
import { LogoMark } from "@/components/Logo";
import { SocialLinks } from "@/components/SocialLinks";
import { useNavLinks } from "@/components/ToolRail";

export function SiteFooter({ year }: { year: number }) {
  const t = useT();
  const { links, path } = useNavLinks();
  const isTool = (href: string) => href.startsWith("/tools/");
  const tools = [...links.filter((l) => isTool(l.href)), { href: "/quiz", label: t("One-minute quiz", "Câu đố một phút") }];
  const more = [
    ...links.filter((l) => !isTool(l.href)),
    { href: "/about#how-we-verify", label: t("How articles are checked", "Bài viết được kiểm chứng thế nào") },
    { href: "/privacy", label: t("Privacy policy", "Chính sách riêng tư") },
  ];
  return (
    <footer className="foot">
      <section className="foot-me" aria-labelledby="lucy-h">
        <Image src="/images/lucy.webp" alt={t("Lucy, the student who built No Fear AI", "Hân, sinh viên làm ra No Fear AI")} width={96} height={96} />
        <div className="foot-hi">
          <h2 id="lucy-h">{t("Hi, I'm Lucy", "Chào bạn, mình là Hân")}</h2>
          <SocialLinks />
        </div>
        <div className="foot-story">
          <p>
            {path === "/"
              ? t(
                  "I'm a student. A paid chatbot once gave me wrong answers in maths and accounting in the same confident tone as the right ones, and it can make up a reference the same way. So I'm building tools that show you which sources can be found.",
                  "Mình là sinh viên. Mình từng thấy một chatbot trả phí trả lời sai nhưng giọng vẫn rất tự tin, và nó cũng có thể đưa ra một trích dẫn không có thật theo đúng cách đó. Vì vậy mình làm công cụ này, để bạn biết nguồn nào tìm thấy được trước khi dùng.",
                )
              : t(
                  "I'm a student, and I'm building tools that show you which sources can be found.",
                  "Mình là sinh viên. Mình làm công cụ này để bạn biết nguồn nào tìm thấy được trước khi dùng.",
                )}
          </p>
          <Link href="/about#why">{t("Why I built this", "Vì sao No Fear AI ra đời")} →</Link>
        </div>
      </section>
      <div className="foot-cols">
        <div className="foot-brand">
          <Link className="logo" href="/">
            <LogoMark size={36} />
            <span>
              No Fear <b>AI</b>
            </span>
          </Link>
          <p>{t("Check your sources before you hand it in.", "Kiểm tra nguồn trước khi nộp bài.")}</p>
        </div>
        <FootList title={t("Tools", "Công cụ")} items={tools} />
        <FootList title={t("Learn more", "Tìm hiểu thêm")} items={more} />
      </div>
      <p className="foot-end">© {year} No Fear AI</p>
    </footer>
  );
}

function FootList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {items.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{l.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
