// Trang chi tiết bài viết: /posts/ten-bai-viet
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/data";
import { CATEGORIES } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Markdown } from "@/components/Markdown";
import { Stars } from "@/components/Stars";
import { Comments } from "@/components/Comments";
import { TagList } from "@/components/TagList";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <div className="band">
      <article>
        <Link className="back" href={`/topics/${post.category}`}>
          ← {CATEGORIES[post.category]}
        </Link>
        <div className="meta">
          <Link className={`tag t-${post.category}`} href={`/topics/${post.category}`}>
            {CATEGORIES[post.category]}
          </Link>
          <span>{formatDate(post.created_at)}</span>
          <span>{post.read_mins} min read</span>
          {post.rating ? <Stars value={post.rating} /> : null}
        </div>
        <h1>{post.title}</h1>
        <Markdown>{post.body}</Markdown>
        <TagList tags={post.tags ?? []} />
        <Comments postId={post.id} slug={post.slug} />
      </article>
    </div>
  );
}
