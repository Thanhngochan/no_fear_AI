// /sitemap.xml: danh sách trang để Google tìm bài mới nhanh hơn.
// Chỉ liệt kê trang đã có nội dung (chủ đề trống, Thư viện trống... thì bỏ qua).
import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getPostCategoryCounts, getSiteCounts, getSitemapData } from "@/lib/data";
import { CATEGORY_KEYS } from "@/lib/types";
import { localePath } from "@/lib/i18n";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${env.siteUrl}${path}`;
  const [{ posts, threads: allThreads }, counts, topicCounts] = await Promise.all([
    getSitemapData(),
    getSiteCounts(),
    getPostCategoryCounts(),
  ]);
  // Diễn đàn đang ẩn thì không mời Google vào
  const threads = env.forumOpen ? allThreads : [];
  const latestPost = posts[0]?.updated_at;

  const pages: MetadataRoute.Sitemap = [
    { url: url("/"), lastModified: latestPost, changeFrequency: "weekly", priority: 1 },
    { url: url("/tools/paper-check"), changeFrequency: "monthly", priority: 0.9 },
    { url: url("/tools/reference-check"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/tools/citation-match"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/quiz"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/guides"), lastModified: latestPost, changeFrequency: "weekly", priority: 0.7 },
    { url: url("/start"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/about"), changeFrequency: "yearly", priority: 0.4 },
    { url: url("/topics"), lastModified: latestPost, changeFrequency: "weekly", priority: 0.5 },
    { url: url("/privacy"), changeFrequency: "yearly", priority: 0.1 },
  ];
  if (counts.library) pages.push({ url: url("/library"), changeFrequency: "weekly", priority: 0.5 });
  if (threads.length) pages.push({ url: url("/forum"), lastModified: threads[0]?.created_at, changeFrequency: "daily", priority: 0.5 });
  for (const c of CATEGORY_KEYS) {
    if (topicCounts[c]) pages.push({ url: url(`/topics/${c}`), changeFrequency: "weekly", priority: 0.6 });
  }
  for (const p of posts.filter((p) => p.vietnamese)) {
    pages.push({ url: url(`/posts/${p.slug}`), lastModified: p.updated_at, changeFrequency: "monthly", priority: 0.8 });
  }

  // Các trang ở trên có đủ hai ngôn ngữ: ghi cả hai địa chỉ và báo cho Google chúng là một cặp
  const both = pages.flatMap((page) => {
    const path = page.url.slice(env.siteUrl.length);
    const languages = { en: url(path), vi: url(localePath("vi", path)) };
    return [
      { ...page, alternates: { languages } },
      { ...page, url: languages.vi, alternates: { languages } },
    ];
  });

  // Công cụ luận văn (tiếng Việt), bài chưa dịch và chủ đề Forum chỉ có một bản
  const single: MetadataRoute.Sitemap = [
    { url: url(localePath("vi", "/tools/thesis-check")), changeFrequency: "monthly", priority: 0.8 },
  ];
  for (const p of posts.filter((p) => !p.vietnamese)) {
    single.push({ url: url(`/posts/${p.slug}`), lastModified: p.updated_at, changeFrequency: "monthly", priority: 0.8 });
  }
  for (const t of threads) {
    single.push({ url: url(`/forum/${t.id}`), lastModified: t.created_at, changeFrequency: "weekly", priority: 0.3 });
  }
  return [...both, ...single];
}
