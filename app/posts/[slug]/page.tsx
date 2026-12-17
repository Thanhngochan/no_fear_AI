// Trang chi tiết bài viết: /posts/ten-bai-viet
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost } from "@/lib/data";
import { CATEGORIES } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Markdown } from "@/components/Markdown";
import { SourceList } from "@/components/SourceList";
import { Comments } from "@/components/Comments";
import { TagList } from "@/components/TagList";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post
    ? pageMeta({
        title: post.title,
        description: post.excerpt,
        path: `/posts/${post.slug}`,
        type: "article",
        publishedTime: post.created_at,
        modifiedTime: post.updated_at,
        image: { url: `/posts/${post.slug}/opengraph-image`, alt: post.title },
      })
    : {};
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
          <span>Published {formatDate(post.created_at)}</span>
          <span>Updated {formatDate(post.updated_at)}</span>
          <span>{post.read_mins} min read</span>
          <span>{post.sources.length} {post.sources.length === 1 ? "source" : "sources"}</span>
        </div>
        <h1>{post.title}</h1>
        <Markdown>{post.body}</Markdown>
        <SourceList sources={post.sources ?? []} updatedAt={post.updated_at} />
        <TagList tags={post.tags ?? []} />
        <Comments postId={post.id} slug={post.slug} />
      </article>
    </div>
  );
}
