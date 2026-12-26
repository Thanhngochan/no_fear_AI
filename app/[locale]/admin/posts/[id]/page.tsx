import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { TranslationEditor } from "@/components/TranslationEditor";
import { PostEditor } from "@/components/PostEditor";
import { deletePost } from "@/app/[locale]/admin/actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditPost({ params, searchParams }: Props) {
  const supabase = await requireAdmin();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const { data: post } = await supabase
    .from("posts")
    .select("id, slug, title, excerpt, body, category, tags, sources, published, updated_at")
    .eq("id", id.data)
    .maybeSingle();
  if (!post) notFound();
  // Chưa có bảng (chưa chạy migration 008) hoặc chưa dịch: ô tiếng Việt để trống
  const { data: vietnamese } = await supabase
    .from("post_translations")
    .select("title, excerpt, body, published")
    .eq("post_id", post.id)
    .eq("locale", "vi")
    .maybeSingle();
  const { saved } = await searchParams;

  return (
    <article className="wide">
      <div className="fhead">
        <h1>Edit post</h1>
        {post.published ? <Link className="btn ghost" href={`/posts/${post.slug}`}>View post</Link> : null}
      </div>
      {saved ? <p className="okm">Post created.</p> : null}
      <PostEditor post={post} />
      <TranslationEditor postId={post.id} slug={post.slug} value={vietnamese} />
      <form action={deletePost} className="box danger">
        <input type="hidden" name="id" value={post.id} />
        <p className="lead">Delete this post and all its comments. This cannot be undone.</p>
        <button className="btn ghost">Delete post</button>
      </form>
    </article>
  );
}
