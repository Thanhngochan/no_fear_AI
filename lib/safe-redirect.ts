// Chống "open redirect": chỉ cho phép quay về đường dẫn NỘI BỘ của blog.
// Ví dụ chặn: ?next=https://trang-lua-dao.com hoặc ?next=//trang-lua-dao.com
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  return next;
}
