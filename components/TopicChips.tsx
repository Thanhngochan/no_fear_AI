// Hàng nút chủ đề, dùng ở trang Guides và trang chủ đề.
// Chỉ hiện chủ đề đã có bài (counts), để người đọc không bấm vào trang trống.
import Link from "@/components/SiteLink";
import { getLocale } from "@/lib/i18n-server";
import { translator } from "@/lib/i18n";
import { CATEGORY_KEYS, categoryNames, type Category } from "@/lib/types";

export async function TopicChips({ active, counts }: { active?: Category; counts: Partial<Record<Category, number>> }) {
  const locale = await getLocale();
  const t = translator(locale);
  const shown = CATEGORY_KEYS.filter((c) => (counts[c] ?? 0) > 0 || c === active);
  if (!shown.length) return null;
  return (
    <nav className="tools" aria-label={t("Topics", "Chủ đề")}>
      <Link className={`chip${!active ? " on" : ""}`} href="/guides">
        {t("All guides", "Tất cả bài")}
      </Link>
      {shown.map((c) => (
        <Link key={c} className={`chip${active === c ? " on" : ""}`} href={`/topics/${c}`}>
          {categoryNames(locale)[c]}
        </Link>
      ))}
    </nav>
  );
}
