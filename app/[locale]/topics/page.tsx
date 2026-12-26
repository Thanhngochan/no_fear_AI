// Tất cả chủ đề + tất cả tag
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { getTagCounts } from "@/lib/data";
import { categoryBlurbs, categoryNames, CATEGORY_KEYS } from "@/lib/types";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("Topics", "Chủ đề"),
    description: t("Browse posts and sources by topic or tag.", "Xem bài viết và nguồn theo chủ đề hoặc tag."),
    path: "/topics",
  });
}

export default async function TopicsPage() {
  const { tags, categories } = await getTagCounts();
  const locale = await getLocale();
  const t = translator(locale);
  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">{t("Topics", "Chủ đề")}</h1>
          <p className="meta">
            {t(
              "Every article and library source sits in one topic and can carry a few tags.",
              "Mỗi bài viết và mỗi nguồn trong thư viện thuộc một chủ đề và có thể có vài tag.",
            )}
          </p>
        </div>
      </div>
      <div className="grid">
        {CATEGORY_KEYS.map((c) => (
          <Link key={c} className="card" href={`/topics/${c}`}>
            <div className={`spine s-${c}`} />
            <div className="in">
              <h3>{categoryNames(locale)[c]}</h3>
              <p>{categoryBlurbs(locale)[c]}</p>
              {/* Chưa có gì thì không hiện "0 items" */}
              {categories[c] ? (
                <span className="meta">
                  {categories[c]} {t(categories[c] === 1 ? "item" : "items", "mục")}
                </span>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
      {tags.length ? (
        <>
          <h2 className="sub">{t("Tags", "Tag")}</h2>
          <ul className="tags big" aria-label={t("All tags", "Tất cả tag")}>
            {tags.map(([t, n]) => (
              <li key={t}>
                <Link href={`/tags/${t}`}>
                  #{t} <span className="n">{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
