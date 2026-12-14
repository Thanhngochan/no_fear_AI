// Một mục trong Thư viện: tài liệu gốc + tóm tắt + nhận xét của tác giả blog
import Link from "next/link";
import { CATEGORIES, LIBRARY_KIND_LABELS, type LibraryItem } from "@/lib/types";
import { Markdown } from "@/components/Markdown";
import { TagList } from "@/components/TagList";

export function LibraryCard({ item }: { item: LibraryItem }) {
  const byline = [item.authors, item.year].filter(Boolean).join(" · ");
  return (
    <article className="lib" id={`item-${item.id}`}>
      <div className="meta">
        <span className={`tag k-${item.kind}`}>{LIBRARY_KIND_LABELS[item.kind]}</span>
        {item.category ? (
          <Link className={`tag t-${item.category}`} href={`/topics/${item.category}`}>
            {CATEGORIES[item.category]}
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
          <Markdown>{item.summary}</Markdown>
        </div>
      ) : null}
      {item.commentary ? (
        <div className="take">
          <strong>My take</strong>
          <Markdown>{item.commentary}</Markdown>
        </div>
      ) : null}
      <TagList tags={item.tags} />
    </article>
  );
}
