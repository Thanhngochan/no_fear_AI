// Thẻ meta cho Google và cho bản xem trước khi chia sẻ link (Facebook, X, Zalo...).
// Ảnh xem trước lấy từ app/opengraph-image.tsx (bài viết có ảnh riêng: app/posts/[slug]/opengraph-image.tsx).
import type { Metadata } from "next";
import { LOCALES, localePath, translator, type Locale } from "@/lib/i18n";

export const SITE_NAME = "No Fear AI";
export const siteTitle = (locale: Locale) =>
  translator(locale)("No Fear AI – Use AI without being fooled by it", "No Fear AI – Dùng AI mà không bị AI lừa");
export const siteDescription = (locale: Locale) =>
  translator(locale)(
    "Built by a student, for students and working people. Paste a reference list from ChatGPT or any chatbot and see which sources are real, retracted or may be made up.",
    "Do một sinh viên làm ra, dành cho sinh viên và người đi làm. Dán danh sách tài liệu tham khảo mà ChatGPT hay chatbot khác viết cho bạn để xem nguồn nào có thật, nguồn nào đã bị rút lại, nguồn nào có thể là bịa.",
  );

// canonical + hreflang: cho Google biết trang này có những bản ngôn ngữ nào.
// available: các ngôn ngữ thật sự có nội dung. Trang /vi đang hiện nội dung tiếng Anh (bài chưa dịch,
// chủ đề Forum) thì trỏ canonical về bản tiếng Anh, để Google không coi là hai trang trùng nhau.
export function pageLanguages(locale: Locale, path: string, available: readonly Locale[] = LOCALES): Metadata["alternates"] {
  const own = available.includes(locale) ? locale : available[0];
  return {
    canonical: localePath(own, path),
    ...(available.length > 1
      ? { languages: { ...Object.fromEntries(available.map((l) => [l, localePath(l, path)])), "x-default": path } }
      : {}),
  };
}

// Metadata cho một trang: tiêu đề, mô tả, link gốc (canonical) và thẻ Open Graph cùng nội dung.
// Trang con khai báo openGraph thì Next.js thay cả khối openGraph của layout, nên phải ghi lại siteName...
// Ảnh mặc định (app/opengraph-image.tsx). Phải ghi rõ vì khối openGraph của trang con thay hẳn khối của layout.
// Trang có ảnh riêng (bài viết: app/posts/[slug]/opengraph-image.tsx) thì truyền đường dẫn ảnh vào "image".
export const defaultImage = (locale: Locale) => ({
  url: localePath(locale, "/opengraph-image"),
  width: 1200,
  height: 630,
  alt: translator(locale)("No Fear AI: use AI without being fooled by it", "No Fear AI: dùng AI mà không bị AI lừa"),
});

export function pageMeta({
  locale,
  title,
  description,
  path,
  available,
  type = "website",
  publishedTime,
  modifiedTime,
  image,
}: {
  locale: Locale;
  title: string;
  description?: string;
  path: string; // viết như bản tiếng Anh, ví dụ "/about"
  available?: readonly Locale[];
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  image?: { url: string; alt: string };
}): Metadata {
  const images = [{ ...defaultImage(locale), ...image }];
  return {
    title,
    description,
    alternates: pageLanguages(locale, path, available),
    openGraph: {
      title,
      description,
      url: localePath(locale, path),
      siteName: SITE_NAME,
      locale: locale === "vi" ? "vi_VN" : "en",
      type,
      images,
      ...(type === "article" ? { publishedTime, modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
