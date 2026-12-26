// Một mục trong Thư viện: tài liệu gốc + tóm tắt + nhận xét của tác giả blog
import Link from "@/components/SiteLink";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { categoryNames, libraryKindNames, type LibraryItem } from "@/lib/types";
import { Markdown } from "@/components/Markdown";
import { TagList } from "@/components/TagList";

export async function LibraryCard({ item }: { item: LibraryItem }) {
  const locale = await getLocale();
  const t = translator(locale);
  const byline = [item.authors, item.year].filter(Boolean).join(" · ");
  return (
    <article className="lib" id={`item-${item.id}`}>
      <div className="meta">
        <span className={`tag k-${item.kind}`}>{libraryKindNames(locale)[item.kind]}</span>
        {item.category ? (
          <Link className={`tag t-${item.category}`} href={`/topics/${item.category}`}>
            {categoryNames(locale)[item.category]}
          </Link>
        ) : null}
      </div>
      <h3>
        {item.url ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer nofollow">
            {item.title} <span aria-hidden="true">↗</span>
          </a>
        ) : (
          item.title
        )}
      </h3>
      {byline ? <p className="by">{byline}</p> : null}
      {item.summary ? (
        <div className="sum">
          <Markdown locale={locale}>{item.summary}</Markdown>
        </div>
      ) : null}
      {item.commentary ? (
        <div className="take">
          <strong>{t("My take", "Nhận xét của mình")}</strong>
          <Markdown locale={locale}>{item.commentary}</Markdown>
        </div>
      ) : null}
      <TagList tags={item.tags} />
    </article>
  );
}
