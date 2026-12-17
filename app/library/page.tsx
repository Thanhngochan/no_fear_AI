// Thư viện: tài liệu gốc (paper, báo cáo PDF, bài báo...) kèm tóm tắt và nhận xét ngắn.
// Lọc bằng ?kind=paper|book|pdf|article và ?topic=<chủ đề>
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { getLibraryItems } from "@/lib/data";
import {
  CATEGORIES,
  CATEGORY_KEYS,
  LIBRARY_KIND_LABELS,
  LIBRARY_KINDS,
  isCategory,
  isLibraryKind,
} from "@/lib/types";
import { LibraryCard } from "@/components/LibraryCard";

export const metadata: Metadata = pageMeta({
  title: "Library",
  description: "The original sources behind the articles, each with a plain-English summary and a note on how far to trust it.",
  path: "/library",
});

type Search = { kind?: string; topic?: string };

function href(params: Search) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  const s = q.toString();
  return s ? `/library?${s}` : "/library";
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  // Chỉ chấp nhận giá trị nằm trong danh sách cho phép
  const kind = isLibraryKind(raw.kind) ? raw.kind : undefined;
  const topic = isCategory(raw.topic) ? raw.topic : undefined;
  const items = await getLibraryItems({ kind, category: topic });

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">Library</h1>
          <p className="meta">
            The original sources behind the articles: papers, reports and official pages, each with a plain-English summary.
          </p>
        </div>
      </div>
      {/* Thư viện còn trống thì không hiện hàng nút lọc */}
      {items.length || kind || topic ? (
        <>
          <nav className="tools" aria-label="Filter by type">
            <Link className={`chip${!kind ? " on" : ""}`} href={href({ topic })}>All types</Link>
            {LIBRARY_KINDS.map((k) => (
              <Link key={k} className={`chip${kind === k ? " on" : ""}`} href={href({ kind: k, topic })}>
                {LIBRARY_KIND_LABELS[k]}
              </Link>
            ))}
          </nav>
          <nav className="tools" aria-label="Filter by topic">
            <Link className={`chip sm${!topic ? " on" : ""}`} href={href({ kind })}>All topics</Link>
            {CATEGORY_KEYS.map((c) => (
              <Link key={c} className={`chip sm${topic === c ? " on" : ""}`} href={href({ kind, topic: c })}>
                {CATEGORIES[c]}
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
              Nothing matches this filter yet. <Link href="/library">See the whole library</Link>.
            </>
          ) : (
            <>
              The library is being filled with the sources behind each article. Until then, the sources for{" "}
              <Link href="/start">Getting started with AI</Link> are listed at the end of that page, and{" "}
              <Link href="/tools/paper-check">Paper Check</Link> can tell you whether a paper holds up.
            </>
          )}
        </div>
      )}
    </div>
  );
}
