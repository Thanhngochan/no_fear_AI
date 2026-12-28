// Thư viện: tài liệu gốc (paper, báo cáo PDF, bài báo...) kèm tóm tắt và nhận xét ngắn.
// Lọc bằng ?kind=paper|book|pdf|article và ?topic=<chủ đề>
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { getLibraryItems } from "@/lib/data";
import {
  categoryNames,
  CATEGORY_KEYS,
  libraryKindNames,
  LIBRARY_KINDS,
  isCategory,
  isLibraryKind,
} from "@/lib/types";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { LibraryCard } from "@/components/LibraryCard";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("Library", "Thư viện"),
    description: t(
      "The original sources behind the articles, each with a plain-English summary and a note on how far to trust it.",
      "Các nguồn gốc đứng sau bài viết, mỗi nguồn có tóm tắt dễ hiểu và ghi chú nên tin đến đâu.",
    ),
    path: "/library",
  });
}

type Search = { kind?: string; topic?: string };

function href(params: Search) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  const s = q.toString();
  return s ? `/library?${s}` : "/library";
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  // Chỉ chấp nhận giá trị nằm trong danh sách cho phép
  const kind = isLibraryKind(raw.kind) ? raw.kind : undefined;
  const topic = isCategory(raw.topic) ? raw.topic : undefined;
  const items = await getLibraryItems({ kind, category: topic });

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{t("Library", "Thư viện")}</h1>
          <p className="meta">
            {t(
              "The original sources behind the articles: papers, reports and official pages, each with a plain-English summary.",
              "Các nguồn gốc đứng sau bài viết: bài nghiên cứu, báo cáo và trang chính thức, mỗi nguồn có tóm tắt dễ hiểu.",
            )}
          </p>
        </div>
      </div>
      {/* Thư viện còn trống thì không hiện hàng nút lọc */}
      {items.length || kind || topic ? (
        <>
          <nav className="tools" aria-label={t("Filter by type", "Lọc theo loại")}>
            <Link className={`chip${!kind ? " on" : ""}`} href={href({ topic })}>{t("All types", "Mọi loại")}</Link>
            {LIBRARY_KINDS.map((k) => (
              <Link key={k} className={`chip${kind === k ? " on" : ""}`} href={href({ kind: k, topic })}>
                {libraryKindNames(locale)[k]}
              </Link>
            ))}
          </nav>
          <nav className="tools" aria-label={t("Filter by topic", "Lọc theo chủ đề")}>
            <Link className={`chip sm${!topic ? " on" : ""}`} href={href({ kind })}>{t("All topics", "Mọi chủ đề")}</Link>
            {CATEGORY_KEYS.map((c) => (
              <Link key={c} className={`chip sm${topic === c ? " on" : ""}`} href={href({ kind, topic: c })}>
                {categoryNames(locale)[c]}
              </Link>
            ))}
          </nav>
        </>
      ) : null}
      {items.length ? (
        <div className="libs">
          {items.map((i) => (
            <LibraryCard key={i.id} item={i} />
          ))}
        </div>
      ) : (
        <div className="empty">
          {kind || topic ? (
            <>
              {t("Nothing matches this filter yet.", "Chưa có mục nào khớp bộ lọc này.")}{" "}
              <Link href="/library">{t("See the whole library", "Xem cả thư viện")}</Link>.
            </>
          ) : (
            t(
              <>
                The library is being filled with the sources behind each article. Until then, the sources for{" "}
                <Link href="/start">Getting started with AI</Link> are listed at the end of that page, and{" "}
                <Link href="/tools/paper-check">Paper Check</Link> can tell you whether a paper was
                retracted, whether it was peer reviewed and what journal it is in.
              </>,
              <>
                Thư viện đang được bổ sung nguồn của từng bài viết. Trong lúc chờ, nguồn của trang{" "}
                <Link href="/start">Bắt đầu với AI</Link> nằm ở cuối trang đó, và bạn có thể dùng{" "}
                <Link href="/tools/paper-check">Kiểm tra bài nghiên cứu</Link> để xem một bài có bị rút lại
                không, đã bình duyệt chưa và đăng ở tạp chí nào.
              </>,
            )
          )}
        </div>
      )}
    </div>
  );
}
