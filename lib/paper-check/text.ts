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
    .normalize("NFC") // có nơi gửi chữ và dấu tách rời ("e" + dấu mũ)
    .trim();
}

// Tên tạp chí/hội nghị viết toàn chữ thường (OpenAlex hay trả về như vậy, ví dụ
// "neural information processing systems") thì viết hoa chữ đầu mỗi từ chính.
// Tên đã có chữ hoa thì giữ nguyên, vì có thể là cách viết riêng (eLife, PLOS ONE).
export const SMALL_WORDS = new Set(["a", "an", "the", "of", "in", "on", "for", "and", "or", "to", "at", "by", "with", "de", "la", "du"]);

export function venueCase(name: string): string {
  if (!name || /\p{Lu}/u.test(name)) return name;
  return name
    .split(" ")
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}
