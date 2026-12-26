import Link from "@/components/SiteLink";
import { getLocale } from "@/lib/i18n-server";
import { translator } from "@/lib/i18n";
import { categoryNames, type PostSummary } from "@/lib/types";
import { TagList } from "@/components/TagList";
import { formatDate } from "@/lib/format";

export async function PostCard({ post }: { post: PostSummary }) {
  const locale = await getLocale();
  const t = translator(locale);
  const sources = (post.sources ?? []).length;
  return (
    <Link className="card" href={`/posts/${post.slug}`}>
      <div className={`spine s-${post.category}`} />
      <div className="in">
        <div className="meta">
          <span className={`tag t-${post.category}`}>{categoryNames(locale)[post.category]}</span>
          <span>{t("Updated", "Cập nhật")} {formatDate(post.updated_at, false, locale)}</span>
          <span>{t(`${post.read_mins} min read`, `${post.read_mins} phút đọc`)}</span>
          <span>{t(`${sources} ${sources === 1 ? "source" : "sources"}`, `${sources} nguồn`)}</span>
          {locale === "vi" && post.translation !== "vi" ? (
            <span>{post.translation === "draft" ? "Bản dịch nháp" : "Bài tiếng Anh"}</span>
          ) : null}
        </div>
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
        <TagList tags={post.tags ?? []} linked={false} />
      </div>
    </Link>
  );
}
