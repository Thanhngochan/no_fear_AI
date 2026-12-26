// Trang một tag: /tags/machine-learning. Gồm bài viết + tài liệu trong Thư viện có tag này.
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { notFound } from "next/navigation";
import { getLibraryItems, getPosts, parsePage } from "@/lib/data";
import { tagSchema } from "@/lib/validation";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { PostCard } from "@/components/PostCard";
import { Pager } from "@/components/Pager";
import { LibraryCard } from "@/components/LibraryCard";

type Props = { params: Promise<{ tag: string }>; searchParams?: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = tagSchema.safeParse((await params).tag);
  return tag.success ? { title: `#${tag.data}`, robots: { index: false } } : {};
}

export default async function TagPage({ params, searchParams }: Props) {
  // Tag lạ (chữ hoa, ký tự đặc biệt, quá dài) => 404, không gửi xuống database
  const parsed = tagSchema.safeParse((await params).tag);
  if (!parsed.success) notFound();
  const tag = parsed.data;
  const locale = await getLocale();
  const t = translator(locale);
  const page = parsePage((await searchParams)?.page);
  const [{ items: posts, hasMore }, items] = await Promise.all([
    getPosts({ tag, page, locale }),
    // Thư viện chỉ hiện ở trang đầu
    page === 1 ? getLibraryItems({ tag }) : Promise.resolve([]),
  ]);

  return (
    <div className="band">
      <Link className="back" href="/topics">← {t("All topics and tags", "Mọi chủ đề và tag")}</Link>
      <div className="fhead">
        <h1 className="ft">#{tag}</h1>
      </div>
      {posts.length ? (
        <div className="grid">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      ) : null}
      <Pager page={page} hasMore={hasMore} href={(n) => (n === 1 ? `/tags/${tag}` : `/tags/${tag}?page=${n}`)} />
      {items.length ? (
        <>
          <h2 className="sub">{t("From the library", "Từ thư viện")}</h2>
          <div className="libs">
            {items.map((i) => (
              <LibraryCard key={i.id} item={i} />
            ))}
          </div>
        </>
      ) : null}
      {!posts.length && !items.length ? <div className="empty">{t(`Nothing tagged #${tag} yet.`, `Chưa có gì gắn tag #${tag}.`)}</div> : null}
    </div>
  );
}
