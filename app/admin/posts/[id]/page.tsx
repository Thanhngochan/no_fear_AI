import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { PostEditor } from "@/components/PostEditor";
import { deletePost } from "@/app/admin/actions";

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
  const { saved } = await searchParams;

  return (
    <article className="wide">
      <div className="fhead">
        <h1>Edit post</h1>
        {post.published ? <Link className="btn ghost" href={`/posts/${post.slug}`}>View post</Link> : null}
      </div>
      {saved ? <p className="okm">Post created.</p> : null}
      <PostEditor post={post} />
      <form action={deletePost} className="box danger">
        <input type="hidden" name="id" value={post.id} />
        <p className="lead">Delete this post and all its comments. This cannot be undone.</p>
        <button className="btn ghost">Delete post</button>
      </form>
    </article>
  );
}
