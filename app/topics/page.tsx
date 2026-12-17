// Tất cả chủ đề + tất cả tag
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { getTagCounts } from "@/lib/data";
import { CATEGORIES, CATEGORY_BLURBS, CATEGORY_KEYS } from "@/lib/types";

export const metadata: Metadata = pageMeta({ title: "Topics", description: "Browse posts and sources by topic or tag.", path: "/topics" });

export default async function TopicsPage() {
  const { tags, categories } = await getTagCounts();
  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">Topics</h1>
          <p className="meta">Every article and library source sits in one topic and can carry a few tags.</p>
        </div>
      </div>
      <div className="grid">
        {CATEGORY_KEYS.map((c) => (
          <Link key={c} className="card" href={`/topics/${c}`}>
            <div className={`spine s-${c}`} />
            <div className="in">
              <h3>{CATEGORIES[c]}</h3>
              <p>{CATEGORY_BLURBS[c]}</p>
              {/* Chưa có gì thì không hiện "0 items" */}
              {categories[c] ? (
                <span className="meta">
                  {categories[c]} {categories[c] === 1 ? "item" : "items"}
                </span>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
      {tags.length ? (
        <>
          <h2 className="sub">Tags</h2>
          <ul className="tags big" aria-label="All tags">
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
