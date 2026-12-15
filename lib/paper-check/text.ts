// Bỏ thẻ HTML (Crossref hay trả về tên bài có <i>, <sub>...) và khoảng trắng thừa
export function cleanText(s: string | undefined | null): string {
  return (s ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
