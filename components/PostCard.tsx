import Link from "next/link";
import { CATEGORIES, type PostSummary } from "@/lib/types";
import { TagList } from "@/components/TagList";
import { formatDate } from "@/lib/format";

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link className="card" href={`/posts/${post.slug}`}>
      <div className={`spine s-${post.category}`} />
      <div className="in">
        <div className="meta">
          <span className={`tag t-${post.category}`}>{CATEGORIES[post.category]}</span>
          <span>Updated {formatDate(post.updated_at)}</span>
          <span>{post.read_mins} min read</span>
          <span>{(post.sources ?? []).length} {(post.sources ?? []).length === 1 ? "source" : "sources"}</span>
        </div>
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
        <TagList tags={post.tags ?? []} linked={false} />
      </div>
    </Link>
  );
}
