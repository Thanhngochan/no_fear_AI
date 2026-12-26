// Danh sách tất cả bài viết, kể cả bản nháp (RLS cho admin thấy hết)
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDate } from "@/lib/format";
import { CATEGORIES, type Category } from "@/lib/types";

export default async function AdminPosts() {
  const supabase = await requireAdmin();
  const { data: posts } = await supabase
    .from("posts")
    .select("id, slug, title, category, tags, published, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <>
      <div className="fhead">
        <h1 className="ft">Posts</h1>
        <Link className="btn" href="/admin/posts/new">New post</Link>
      </div>
      <ul className="threads">
        {(posts ?? []).map((p) => (
          <li key={p.id}>
            <Link href={`/admin/posts/${p.id}`}>
              <div className="meta">
                <span className={`tag t-${p.category}`}>{CATEGORIES[p.category as Category] ?? p.category}</span>
                <span className={p.published ? "okm" : "hidden"}>{p.published ? "Published" : "Draft"}</span>
                <span>Updated {formatDate(p.updated_at, true)}</span>
                {p.tags?.length ? <span>{p.tags.map((t: string) => `#${t}`).join(" ")}</span> : null}
              </div>
              <h3>{p.title}</h3>
              <span className="count">Edit</span>
            </Link>
          </li>
        ))}
      </ul>
      {posts?.length ? null : <div className="empty">No posts yet.</div>}
    </>
  );
}
