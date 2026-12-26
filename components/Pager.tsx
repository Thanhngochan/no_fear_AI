// Nút chuyển trang cho danh sách dài: "Newer" (trang trước) và "Older" (trang sau).
import { getT } from "@/lib/i18n-server";
import Link from "@/components/SiteLink";

export async function Pager({ page, hasMore, href }: { page: number; hasMore: boolean; href: (page: number) => string }) {
  if (page <= 1 && !hasMore) return null;
  const t = await getT();
  return (
    <nav className="pager" aria-label={t("Pages", "Các trang")}>
      {page > 1 ? (
        <Link className="btn ghost" href={href(page - 1)} rel="prev">
          ← {t("Newer", "Mới hơn")}
        </Link>
      ) : (
        <span />
      )}
      <span className="meta">{t("Page", "Trang")} {page}</span>
      {hasMore ? (
        <Link className="btn ghost" href={href(page + 1)} rel="next">
          {t("Older", "Cũ hơn")} →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
