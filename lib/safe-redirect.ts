// Chống "open redirect": chỉ cho phép quay về đường dẫn NỘI BỘ của blog.
// Ví dụ chặn: ?next=https://trang-lua-dao.com, ?next=//trang-lua-dao.com, ?next=/\t/trang-lua-dao.com
// Giữ lại ?query và #anchor, để người đọc quay về đúng chỗ (ví dụ phần bình luận).
import { localePath, splitLocale } from "@/lib/i18n";

const BASE = "http://internal.invalid";

export function safeNextPath(next: string | null | undefined): string {
  if (!next || next.length > 512 || !next.startsWith("/") || next.startsWith("//")) return "/";
  // Ký tự điều khiển (tab, xuống dòng) bị trình duyệt bỏ đi, có thể biến "/\t/x" thành "//x"
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return "/";
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return "/";
    // Không quay lại trang đăng nhập / callback (tránh vòng lặp)
    const { locale, path } = splitLocale(url.pathname);
    if (path === "/login" || path.startsWith("/auth/")) return localePath(locale, "/");
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

// Link tới trang đăng nhập (cùng ngôn ngữ với trang đang đọc), kèm trang cần quay về sau khi đăng nhập xong
export function loginHref(next: string): string {
  const path = safeNextPath(next);
  const login = localePath(splitLocale(path).locale, "/login");
  return path === "/" ? login : `${login}?next=${encodeURIComponent(path)}`;
}
