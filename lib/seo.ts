// Thẻ meta cho Google và cho bản xem trước khi chia sẻ link (Facebook, X, Zalo...).
// Ảnh xem trước lấy từ app/opengraph-image.tsx (bài viết có ảnh riêng: app/posts/[slug]/opengraph-image.tsx).
import type { Metadata } from "next";

export const SITE_NAME = "No Fear AI";
export const SITE_TITLE = "No Fear AI – Check if a study is real, learn AI safely";
export const SITE_DESCRIPTION =
  "Clear answers about AI for students and working people, with sources you can check. Paste a DOI or paper title to see if a study holds up.";

// Metadata cho một trang: tiêu đề, mô tả, link gốc (canonical) và thẻ Open Graph cùng nội dung.
// Trang con khai báo openGraph thì Next.js thay cả khối openGraph của layout, nên phải ghi lại siteName...
// Ảnh mặc định (app/opengraph-image.tsx). Phải ghi rõ vì khối openGraph của trang con thay hẳn khối của layout.
// Trang có ảnh riêng (bài viết: app/posts/[slug]/opengraph-image.tsx) thì truyền đường dẫn ảnh vào "image".
const DEFAULT_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "No Fear AI: clear answers about AI, with sources you can check",
};

export function pageMeta({
  title,
  description,
  path,
  type = "website",
  publishedTime,
  modifiedTime,
  image,
}: {
  title: string;
  description?: string;
  path: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  image?: { url: string; alt: string };
}): Metadata {
  const images = [image ? { ...DEFAULT_IMAGE, ...image } : DEFAULT_IMAGE];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en",
      type,
      images,
      ...(type === "article" ? { publishedTime, modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
