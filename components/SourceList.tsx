// Danh sách nguồn + ngày cập nhật, hiện ở cuối mỗi bài và ở các trang tĩnh (Start here, About).
import Link from "@/components/SiteLink";
import type { Source } from "@/lib/types";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { formatDate } from "@/lib/format";

// Chỉ hiện link http(s): dữ liệu cũ hoặc nhập tay sai không thành link javascript:
function safeHref(href: string) {
  return /^https?:\/\//i.test(href) ? href : null;
}

export async function SourceList({ sources, updatedAt }: { sources: Source[]; updatedAt?: string }) {
  const locale = await getLocale();
  const t = translator(locale);
  return (
    <section className="sources" aria-labelledby="sources-h">
      <h2 id="sources-h">{t("Sources", "Nguồn")}</h2>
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
        <p className="meta">{t("No sources listed yet.", "Chưa có nguồn nào.")}</p>
      )}
      <p className="meta">
        {updatedAt ? <span>{t("Last updated", "Cập nhật lần cuối")} {formatDate(updatedAt, false, locale)}.</span> : null}
        <span>
          {t("Spotted a mistake or a better source?", "Thấy chỗ sai hoặc có nguồn tốt hơn?")}{" "}
          <Link href="/about#corrections">{t("Let me know", "Báo cho mình nhé")}</Link>.
        </span>
      </p>
    </section>
  );
}
