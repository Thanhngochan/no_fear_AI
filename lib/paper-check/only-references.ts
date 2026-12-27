// Chặn phần bài viết trước khi gửi đi. Reference Check chỉ được gửi danh sách nguồn, không bao giờ gửi bài viết,
// kể cả khi người dùng bôi đen nhầm một đoạn trong bài hoặc có đoạn văn nằm ngay dưới danh sách nguồn.
//
// Dòng "Your essay is never sent" trong thanh bên Google Docs dựa vào file này: nới lỏng quy tắc ở đây thì phải sửa cả dòng đó.
// Thà giữ lại nhầm một nguồn (người dùng được báo) còn hơn gửi nhầm một đoạn văn.
import { NAME, PARTICLE, splitDocument, splitList } from "./citations";
import { cleanReference } from "./references";

const SURNAME = String.raw`(?:${PARTICLE}\s+)*${NAME}(?:[\s-]${NAME}){0,2}`;
const DATE = String.raw`(?:1[5-9]|20)\d\d[a-z]?|n\.\s?d\.?|in press|forthcoming`;

// Cách một trích dẫn bắt đầu bằng tên người
const PERSON = [
  new RegExp(String.raw`^${SURNAME},\s*(?:\p{Lu}\.|\p{Lu}{1,3}(?=[\s,&.]))`, "u"), // Smith, J. / Smith, J 2020
  new RegExp(String.raw`^${NAME}(?:\s${NAME})?\s+\p{Lu}{1,3}(?:[,.]\s|\s+(?:et al|\())`, "u"), // Smith J, Lee K. / Smith J (2020)
  new RegExp(String.raw`^(?:\p{Lu}\.\s*-?)+\s*${SURNAME}(?:,|\s+(?:and|&|et al)\b|\s*\()`, "u"), // J. Smith, K. Lee, "..."
  new RegExp(String.raw`^${SURNAME},\s+${NAME}(?:\s+\p{Lu}\.)?(?:\.|,\s+(?:and|et al)\b)`, "u"), // Smith, John. / Smith, John, and
];
// Bắt đầu bằng tên tổ chức hoặc tên bài: câu văn cũng có thể giống vậy ("Hanoi 2020. The city was quiet."),
// nên chỉ nhận khi đoạn này nằm dưới mục References
const TITLE = [
  new RegExp(String.raw`^\p{Lu}[^()]{1,250}\((?:${DATE})(?:,[^)]{0,30})?\)\s*[.,:]?\s*(?=["“'‘*_\p{Lu}\d])`, "u"), // Tổ chức (2020). Tên
  new RegExp(String.raw`^\p{Lu}[^().\d]{1,120}\.?\s(?:19|20)\d\d[a-z]?[,.]\s*["“'‘*_\p{Lu}]`, "u"), // Tổ chức 2020, Tên
  /^["“][^"”]{8,300}[,.?!]?["”]/, // "Tên bài." Trang web, 2020
];
const HAS_DATE = new RegExp(String.raw`(?<!\d)(?:${DATE})(?!\d)`, "i");
const HAS_LINK = /https?:\/\/|www\.|\b10\.\d{4,9}\/|\barxiv:/i;

// "Smith (2020) argues that...": sau năm là một động từ, tức là câu văn chứ không phải trích dẫn
const SENTENCE = new RegExp(String.raw`\((?:${DATE})[^)]{0,40}\)(?:['’]s)?,?\s+(?!pp?\b|no\b|vol\b|doi\b|https?\b|in\b|edn?\b|eds?\b|arxiv\b|trang\b|tr\b)\p{Ll}{2,}`, "u");
// Từ hay gặp trong câu văn, ít gặp trong trích dẫn
const PROSE =
  /(?<![\p{L}'’])(?:is|are|was|were|be|been|has|have|had|this|these|those|that|which|we|our|i|my|it|they|their|he|she|his|her|because|however|therefore|although|also|may|might|would|could|should|will|cannot|not|argues?|argued|shows?|showed|suggests?|suggested|found|claims?|là|được|này|rằng|những|nhưng|mình|tôi|chúng|vì|nên|đã|sẽ|cũng|không|thì|mà)(?![\p{L}'’])/giu;

/** inList: đoạn này nằm dưới mục References. Ngoài mục đó (người dùng tự bôi đen) thì xét chặt hơn. */
export function looksLikeReference(raw: string, inList = true): boolean {
  const text = cleanReference(raw).replace(/^[-–•*_\s]+/, "");
  if (text.length < 15 || text.length > 1500 || SENTENCE.test(text)) return false;
  const count = text.split(/\s+/).length;
  const prose = text.match(PROSE)?.length ?? 0;
  if (prose >= 3 && prose / count > (inList ? 0.3 : 0.1)) return false;
  if (PERSON.some((r) => r.test(text))) return HAS_DATE.test(text) || HAS_LINK.test(text);
  if (!inList || prose >= 6) return false;
  // Trang web không có tác giả: một tên ngắn kèm đường link
  if (HAS_LINK.test(text) && count <= 40) return true;
  return HAS_DATE.test(text) && TITLE.some((r) => r.test(text));
}

/** Chia các đoạn thành phần được gửi đi kiểm tra và phần giữ lại trên máy. */
export function onlyReferences<T extends { text: string; inList?: boolean }>(items: T[]): { send: T[]; held: T[] } {
  const send: T[] = [];
  const held: T[] = [];
  for (const item of items) (looksLikeReference(item.text, item.inList === true) ? send : held).push(item);
  return { send, held };
}

/** Đoạn văn nằm lẫn trong danh sách nguồn (lời cam đoan, ghi chú cuối bài): không tính là một nguồn khi so trích dẫn. */
export function isProse(text: string): boolean {
  const clean = cleanReference(text);
  if (looksLikeReference(text) || (PERSON.some((r) => r.test(clean)) && !SENTENCE.test(clean))) return false;
  return (text.match(PROSE)?.length ?? 0) >= 3 || SENTENCE.test(text);
}

/**
 * Ô Reference Check trên web, trước khi gửi. Dán cả bài thì chỉ lấy phần dưới mục References (removed = true).
 * Không có mục đó mà phần lớn là câu văn thì essay = true: form không gửi gì.
 */
export function referencePart(text: string): { list: string; removed: boolean; essay: boolean } {
  const { body, list } = splitDocument(text);
  if (list !== null) return { list: list.trim(), removed: body.length > 0, essay: false };
  const items = splitList(text);
  const prose = items.filter(isProse).length;
  return { list: text, removed: false, essay: prose > items.length - prose };
}
