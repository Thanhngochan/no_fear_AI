// Đọc biến môi trường ở MỘT chỗ. Secrets (khoá bí mật) chỉ nằm trong .env.local
// hoặc trong cài đặt Vercel, không bao giờ viết thẳng vào code.
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  // Tên miền chính, dùng cho sitemap, robots.txt và link trong thẻ chia sẻ (không có "/" ở cuối).
  // Chưa đặt NEXT_PUBLIC_SITE_URL thì dùng tên miền production Vercel tự cung cấp, rồi mới tới localhost.
  siteUrl: (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/+$/, ""),
  // Diễn đàn đang ẩn với khách (dữ liệu vẫn còn nguyên). Mở lại: đặt FORUM=on trên Vercel rồi Redeploy.
  forumOpen: process.env.FORUM === "on",
};

// Chưa điền .env.local => web chạy bằng dữ liệu mẫu (lib/mock-posts.ts)
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey);
