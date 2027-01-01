// Link gửi trong tin nhắn hay bị dính chữ đứng sau: "/vi/tools/reference-checkLưu nhé" -> trang 404.
// Các trang dưới đây không có trang con nào tên bắt đầu như vậy, nên cắt phần thừa và mở đúng trang.
const PAGES = ["/tools/reference-check", "/tools/citation-match", "/tools/paper-check", "/tools/thesis-check", "/quiz"];

/** Đường dẫn đúng (không có /vi), hoặc null khi địa chỉ không bị dính chữ. */
export function unglue(path: string): string | null {
  return PAGES.find((p) => path.startsWith(p) && path.length > p.length && path[p.length] !== "/") ?? null;
}
