// Đọc biến môi trường ở MỘT chỗ. Secrets (khoá bí mật) chỉ nằm trong .env.local
// hoặc trong cài đặt Vercel, không bao giờ viết thẳng vào code.
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

// Chưa điền .env.local => web chạy bằng dữ liệu mẫu (lib/mock-posts.ts)
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey);
