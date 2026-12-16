import Link from "next/link";
import { CATEGORIES, type PostSummary } from "@/lib/types";
import { Stars } from "@/components/Stars";
import { TagList } from "@/components/TagList";
import { formatDate } from "@/lib/format";

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link className="card" href={`/posts/${post.slug}`}>
      <div className={`spine s-${post.category}`} />
      <div className="in">
        <div className="meta">
          <span className={`tag t-${post.category}`}>{CATEGORIES[post.category]}</span>
          <span>{formatDate(post.created_at)}</span>
          <span>{post.read_mins} min read</span>
        </div>
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
        {post.rating ? <Stars value={post.rating} /> : null}
        <TagList tags={post.tags ?? []} linked={false} />
      </div>
    </Link>
  );
}
