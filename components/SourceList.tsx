// Danh sách nguồn + ngày cập nhật, hiện ở cuối mỗi bài và ở các trang tĩnh (Start here, About).
import Link from "next/link";
import type { Source } from "@/lib/types";
import { formatDate } from "@/lib/format";

// Chỉ hiện link http(s): dữ liệu cũ hoặc nhập tay sai không thành link javascript:
function safeHref(href: string) {
  return /^https?:\/\//i.test(href) ? href : null;
}

export function SourceList({ sources, updatedAt }: { sources: Source[]; updatedAt?: string }) {
  return (
    <section className="sources" aria-labelledby="sources-h">
      <h2 id="sources-h">Sources</h2>
      {sources.length ? (
        <ol>
          {sources.map((s, i) => {
            const href = safeHref(s.url);
            return (
              <li key={i}>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                    {s.title} <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  s.title
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="meta">No sources listed yet.</p>
      )}
      <p className="meta">
        {updatedAt ? <>Last updated {formatDate(updatedAt)}. </> : null}
        Spotted a mistake or a better source? <Link href="/about#corrections">Let me know</Link>.
      </p>
    </section>
  );
}
