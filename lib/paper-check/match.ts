// So tên bài báo người dùng nhập với tên các bài tìm được.
// Mục đích: khi không bài nào đủ giống, báo rõ "không tìm thấy" thay vì đưa ra danh sách
// bài không liên quan (trích dẫn do chatbot bịa ra thường rơi vào trường hợp này).
// Đây cũng là nền cho việc kiểm tra cả danh sách tài liệu tham khảo sau này.

// Từ quá phổ biến trong tên bài báo, bỏ qua khi so từng từ
const STOPWORDS = new Set([
  "a", "an", "the", "of", "in", "on", "for", "and", "or", "to", "with", "by", "at", "from",
  "as", "is", "are", "its", "via", "vs", "versus", "into", "about", "between", "using",
]);

// Chữ thường, bỏ dấu, chỉ giữ chữ và số (mọi ngôn ngữ)
export function normalizeTitle(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d") // "đ" không phải chữ d thêm dấu nên phải đổi riêng
    .replace(/ı/g, "i") // chữ i không chấm của tiếng Thổ Nhĩ Kỳ, có trong vài bản ghi ("Bourdıeu")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function contentWords(normalized: string): Set<string> {
  return new Set(normalized.split(" ").filter((w) => w && !STOPWORDS.has(w)));
}

// Khoảng cách Levenshtein, quy về 0..1 (1 = giống hệt). Bắt lỗi gõ sai, thiếu dấu câu.
function editSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  // Tên bài báo dài tối đa vài trăm ký tự: bảng một hàng là đủ nhanh
  if (a.length > 600 || b.length > 600) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}

// Tối thiểu bao nhiêu từ thì mới tin việc "tên này nằm trọn trong chuỗi kia"
// (tránh trường hợp tên ngắn như "Deep learning" khớp với mọi câu có hai chữ đó)
const MIN_WORDS_FOR_CONTAINMENT = 4;

// Độ giống nhau 0..1 giữa chuỗi người dùng nhập và tên một bài báo
export function titleSimilarity(query: string, title: string): number {
  const q = normalizeTitle(query);
  const t = normalizeTitle(title);
  if (!q || !t) return 0;

  const qw = contentWords(q);
  const tw = contentWords(t);
  let shared = 0;
  for (const w of qw) if (tw.has(w)) shared++;
  const dice = qw.size + tw.size ? (2 * shared) / (qw.size + tw.size) : 0;

  // Chỉ nhập phần đầu của một tên bài dài: mọi từ đã nhập đều có trong tên bài,
  // và chiếm ít nhất nửa số từ của tên bài => coi là đúng bài.
  const queryInTitle =
    qw.size >= MIN_WORDS_FOR_CONTAINMENT && shared === qw.size && shared / tw.size >= 0.5 ? 0.9 : 0;
  // Dán cả trích dẫn (tác giả, năm, tên bài, tạp chí): tên bài nằm trọn trong chuỗi nhập.
  // Chỉ xếp vào mức "gần giống", vì một tên bịa dài cũng có thể chứa trọn tên một bài có thật.
  const titleInQuery = tw.size >= MIN_WORDS_FOR_CONTAINMENT && shared === tw.size ? 0.8 : 0;
  const contained = Math.max(queryInTitle, titleInQuery);

  return Math.max(editSimilarity(q, t), dice, contained);
}

// Từ mức này trở lên: coi là đúng bài (chỉ khác chữ hoa, dấu câu, lỗi gõ nhỏ)
export const MATCH_THRESHOLD = 0.85;
// Từ mức này đến dưới MATCH: tên gần giống, cần người dùng tự đối chiếu
export const CLOSE_THRESHOLD = 0.5;

export type MatchLevel = "match" | "close" | "none";

export function matchLevel(score: number): MatchLevel {
  if (score >= MATCH_THRESHOLD) return "match";
  if (score >= CLOSE_THRESHOLD) return "close";
  return "none";
}

// Chấm điểm và sắp xếp kết quả tìm kiếm, bài giống nhất lên đầu
export function rankByTitle<T extends { title: string }>(query: string, hits: T[]) {
  const ranked = hits
    .map((hit) => ({ hit, score: titleSimilarity(query, hit.title) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked[0]?.score ?? 0;
  return { ranked, best, level: matchLevel(best) };
}
