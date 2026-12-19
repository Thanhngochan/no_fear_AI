// Content Security Policy (CSP): lớp chống XSS thứ hai.
// Dù kẻ xấu chèn được thẻ <script> vào trang, trình duyệt cũng không chạy nó,
// vì script đó không có "nonce" (mã ngẫu nhiên mới cho từng lượt tải trang).
// Next.js tự gắn nonce vào script của chính nó (đọc từ header CSP trong request).
//
// Thêm dịch vụ ngoài mới (script, iframe, API gọi từ trình duyệt)? Thêm tên miền vào đây,
// nếu không trình duyệt sẽ chặn và báo lỗi "Content Security Policy" trong Console.
import { env } from "@/lib/env";

const TURNSTILE = "https://challenges.cloudflare.com";

export function newNonce(): string {
  return btoa(crypto.randomUUID());
}

export function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";

  // Trình duyệt gọi thẳng Supabase khi đăng nhập (email, Google/Apple)
  const supabase = env.supabaseUrl ? new URL(env.supabaseUrl) : null;
  const connect = ["'self'"];
  if (supabase) connect.push(supabase.origin, `wss://${supabase.host}`);
  if (isDev) connect.push("https://va.vercel-scripts.com");

  const directives = [
    "default-src 'self'",
    // 'strict-dynamic': script có nonce được phép tải thêm script khác (Turnstile, Vercel Analytics).
    // Tên miền Turnstile để lại cho trình duyệt cũ chưa hiểu 'strict-dynamic'.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${TURNSTILE}${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
    // React có dùng style="..." trong trang; chèn CSS ít nguy hiểm hơn chèn script nhiều.
    "style-src 'self' 'unsafe-inline'",
    // Ảnh trong bài viết có thể đến từ trang ngoài (https). Forum đã chặn ảnh ngoài ở Markdown.tsx.
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    `frame-src ${TURNSTILE}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];
  return directives.join("; ");
}
