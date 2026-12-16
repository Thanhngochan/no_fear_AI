// Hàng nút chủ đề, dùng ở trang chủ và trang chủ đề
import Link from "next/link";
import { CATEGORIES, CATEGORY_KEYS, type Category } from "@/lib/types";

export function TopicChips({ active }: { active?: Category }) {
  return (
    <nav className="tools" aria-label="Topics">
      <Link className={`chip${!active ? " on" : ""}`} href="/">
        All articles
      </Link>
      {CATEGORY_KEYS.map((c) => (
        <Link key={c} className={`chip${active === c ? " on" : ""}`} href={`/topics/${c}`}>
          {CATEGORIES[c]}
        </Link>
      ))}
    </nav>
  );
}
