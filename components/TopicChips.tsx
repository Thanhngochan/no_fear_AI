// Hàng nút chủ đề, dùng ở trang chủ và trang chủ đề.
// Chỉ hiện chủ đề đã có bài (counts), để người đọc không bấm vào trang trống.
import Link from "next/link";
import { CATEGORIES, CATEGORY_KEYS, type Category } from "@/lib/types";

export function TopicChips({ active, counts }: { active?: Category; counts: Partial<Record<Category, number>> }) {
  const shown = CATEGORY_KEYS.filter((c) => (counts[c] ?? 0) > 0 || c === active);
  if (!shown.length) return null;
  return (
    <nav className="tools" aria-label="Topics">
      <Link className={`chip${!active ? " on" : ""}`} href="/">
        All articles
      </Link>
      {shown.map((c) => (
        <Link key={c} className={`chip${active === c ? " on" : ""}`} href={`/topics/${c}`}>
          {CATEGORIES[c]}
        </Link>
      ))}
    </nav>
  );
}
