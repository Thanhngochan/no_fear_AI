// Nút chuyển trang cho danh sách dài: "Newer" (trang trước) và "Older" (trang sau).
import Link from "next/link";

export function Pager({ page, hasMore, href }: { page: number; hasMore: boolean; href: (page: number) => string }) {
  if (page <= 1 && !hasMore) return null;
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 ? (
        <Link className="btn ghost" href={href(page - 1)} rel="prev">
          ← Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="meta">Page {page}</span>
      {hasMore ? (
        <Link className="btn ghost" href={href(page + 1)} rel="next">
          Older →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
