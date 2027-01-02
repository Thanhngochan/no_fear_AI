// /robots.txt: cho Google đọc mọi trang công khai, trừ trang quản trị, đăng nhập và trang kết quả Paper Check
import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // "/tools/paper-check?" chặn trang kết quả (?q=...) nhưng vẫn cho đọc trang công cụ
      disallow: ["/admin", "/auth/", "/login", "/vi/login", "/my-lists", "/vi/my-lists", "/tools/paper-check?", "/vi/tools/paper-check?"],
    },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
