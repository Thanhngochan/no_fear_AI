// /sitemap.xml: danh sách trang để Google tìm bài mới nhanh hơn.
// Chỉ liệt kê trang đã có nội dung (chủ đề trống, Thư viện trống... thì bỏ qua).
import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getPostCategoryCounts, getSiteCounts, getSitemapData } from "@/lib/data";
import { CATEGORY_KEYS } from "@/lib/types";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${env.siteUrl}${path}`;
  const [{ posts, threads }, counts, topicCounts] = await Promise.all([
    getSitemapData(),
    getSiteCounts(),
    getPostCategoryCounts(),
  ]);
  const latestPost = posts[0]?.updated_at;

  const pages: MetadataRoute.Sitemap = [
    { url: url("/"), lastModified: latestPost, changeFrequency: "weekly", priority: 1 },
    { url: url("/tools/paper-check"), changeFrequency: "monthly", priority: 0.9 },
    { url: url("/tools/reference-check"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/start"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/about"), changeFrequency: "yearly", priority: 0.4 },
    { url: url("/topics"), lastModified: latestPost, changeFrequency: "weekly", priority: 0.5 },
    { url: url("/privacy"), changeFrequency: "yearly", priority: 0.1 },
  ];
  if (counts.library) pages.push({ url: url("/library"), changeFrequency: "weekly", priority: 0.5 });
  if (counts.threads) pages.push({ url: url("/forum"), lastModified: threads[0]?.created_at, changeFrequency: "daily", priority: 0.5 });
  for (const c of CATEGORY_KEYS) {
    if (topicCounts[c]) pages.push({ url: url(`/topics/${c}`), changeFrequency: "weekly", priority: 0.6 });
  }
  for (const p of posts) {
    pages.push({ url: url(`/posts/${p.slug}`), lastModified: p.updated_at, changeFrequency: "monthly", priority: 0.8 });
  }
  for (const t of threads) {
    pages.push({ url: url(`/forum/${t.id}`), lastModified: t.created_at, changeFrequency: "weekly", priority: 0.3 });
  }
  return pages;
}
