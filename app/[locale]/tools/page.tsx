// Danh sách công cụ nhỏ của blog
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/seo";

const INTRO = {
  en: "Small, free tools for reading research with a clear head.",
  vi: "Những công cụ nhỏ, miễn phí, giúp bạn đọc nghiên cứu một cách tỉnh táo.",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta({ locale, title: locale === "vi" ? "Công cụ" : "Tools", description: INTRO[locale], path: "/tools" });
}

export default async function ToolsPage() {
  const locale = await getLocale();
  const t = translator(locale);
  const tools = [
    {
      href: "/tools/paper-check",
      name: t("Paper Check", "Kiểm tra bài nghiên cứu"),
      blurb: t(
        "Paste a DOI or a paper title. Get a plain-English report on retractions, peer review, the journal, citations and funding.",
        "Dán DOI hoặc tên bài. Nhận báo cáo dễ hiểu: bài có bị rút lại không, đã bình duyệt chưa, đăng ở tạp chí nào, được trích dẫn ra sao và ai tài trợ.",
      ),
      spine: "s-research",
    },
    {
      href: "/tools/reference-check",
      name: t("Reference Check", "Kiểm tra trích dẫn"),
      blurb: t(
        "Paste your essay or just the reference list. See which sources exist, which were retracted, which may be made up by an AI chatbot, and which citations have no source. Copy the real ones in APA 7th or Harvard.",
        "Dán cả bài, hoặc chỉ danh sách nguồn. Xem nguồn nào có thật, nguồn nào đã bị rút lại, nguồn nào có thể do chatbot AI bịa ra, và trích dẫn nào còn thiếu nguồn. Chép được các nguồn có thật theo kiểu APA 7th hoặc Harvard.",
      ),
      spine: "s-ai-learning",
    },
    {
      href: "/tools/citation-match",
      name: t("Citation Match", "So trích dẫn với danh sách nguồn"),
      blurb: t(
        "Paste your essay or paper. Find citations that are missing from the reference list, and sources you never cite. Your text stays in your browser.",
        "Dán bài viết của bạn. Tìm trích dẫn không có trong danh sách nguồn và nguồn không được nhắc tới. Bài viết không rời khỏi trình duyệt.",
      ),
      spine: "s-ai-learning",
    },
  ];
  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{t("Tools", "Công cụ")}</h1>
          <p className="meta">{INTRO[locale]}</p>
        </div>
      </div>
      <div className="grid">
        {tools.map((tool) => (
          <Link key={tool.href} className="card" href={tool.href}>
            <div className={`spine ${tool.spine}`} />
            <div className="in">
              <h3>{tool.name}</h3>
              <p>{tool.blurb}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
