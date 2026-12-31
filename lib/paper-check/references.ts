// Kiểm tra cả danh sách tài liệu tham khảo: tách danh sách thành từng trích dẫn,
// đoán tên bài / năm / tác giả đầu, rồi so với bài tìm được.
// File này chỉ có hàm thuần (không gọi mạng) để test được; phần gọi API nằm ở reference-lookup.ts.
import { translator, type Locale } from "../i18n";
import { cleanLine, cleanLines } from "./clean-paste";
import { parsePaperId, type PaperId } from "./ids";
import { normalizeTitle, titleSimilarity, CLOSE_THRESHOLD, MATCH_THRESHOLD } from "./match";
import { harvardItalicTitle } from "./source-type";
import { firstAuthorName, sameVietnameseName } from "./vietnamese";
import type { FirstAuthor } from "./first-author";

export const MAX_REFERENCES = 25;
export const MAX_LIST_LENGTH = 20000;

// ---------- Tách danh sách ----------

export const NUMBERING = /^\s*(?:\[\d{1,3}\]|\(\d{1,3}\)|\d{1,3}[.)])\s+/;
const HEADING = /^(?:references?|bibliography|works cited|reference list|sources|tài liệu tham khảo)\s*:?$/i;
// Dòng nối tiếp của trích dẫn trước (khi dán từ PDF, một trích dẫn bị ngắt thành nhiều dòng)
const CONTINUATION = /^(?:\p{Ll}|https?:|doi:|10\.\d{4,9}\/|&|\(|\d{1,4}[-–(:,])/u;

// Bỏ markdown, gạch đầu dòng và số thứ tự ở đầu ("- ", "1.", "[3]"), rồi gộp khoảng trắng của một trích dẫn
export const cleanReference = (s: string) =>
  cleanLine(s).replace(/^\s*[-•●○◦▪‣·]\s+/, "").replace(NUMBERING, "").replace(/\s+/g, " ").trim();

export function splitReferences(text: string): string[] {
  const clean = cleanLines(text.replace(/\r\n?/g, "\n").split("\n")).join("\n").slice(0, MAX_LIST_LENGTH);
  let items: string[];
  if (/\n[ \t]*\n/.test(clean)) {
    // Có dòng trống: mỗi khối là một trích dẫn
    items = clean.split(/\n[ \t]*\n/).map((b) => b.replace(/\s*\n\s*/g, " "));
  } else {
    items = [];
    for (const line of clean.split("\n")) {
      const t = line.trim();
      if (!t) continue;
      const prev = items.length ? items[items.length - 1] : undefined;
      if (prev !== undefined && !NUMBERING.test(t) && (CONTINUATION.test(t) || /[-–]$/.test(prev))) {
        // Từ bị ngắt bằng dấu gạch nối ở cuối dòng thì nối liền, còn lại thêm khoảng trắng
        items[items.length - 1] = /\p{L}-$/u.test(prev) ? prev.slice(0, -1) + t : `${prev} ${t}`;
      } else {
        items.push(t);
      }
    }
  }
  return items
    .map(cleanReference)
    .filter((s) => s.length >= 15 && !HEADING.test(s));
}

// ---------- Đọc một trích dẫn ----------

export type ParsedReference = {
  raw: string;
  id: PaperId | null;
  title?: string;
  // Phần trước dấu "?" khi tên bài có câu hỏi ở giữa: phòng khi phần sau thật ra là tên tạp chí
  shortTitle?: string;
  year?: number;
  firstAuthor?: string;
  firstAuthorName?: string; // cả tên: "Trần, H. L.", "Trần Hoàng Long". Chỉ dùng để so với tên người Việt
  // Các phần dưới đây để nhận ra loại nguồn (source-type.ts)
  before?: string; // phần đứng trước năm hoặc tên: tác giả
  tail?: string; // phần đứng sau tên: nơi đăng, nhà xuất bản (đã bỏ link)
  quoted?: boolean; // tên nằm trong ngoặc kép hoặc ngoặc đơn
  shortName?: string; // tên chỉ có một từ ("Sapiens"): quá ngắn để so với tên bài khác
};

const NAME = String.raw`\p{Lu}[\p{L}'’\-]+`;
// APA / Harvard: "Vaswani, A., ..." hoặc "van der Berg, J."
const AUTHOR_COMMA = new RegExp(String.raw`^((?:(?:van|von|de|der|den|da|di|du|le|la)\s+)*${NAME}(?:[\s-]${NAME})?)\s*,\s*\p{Lu}`, "u");
// IEEE: "A. Vaswani, N. Shazeer" hoặc "A. N. Gomez"
const AUTHOR_INITIALS_FIRST = new RegExp(String.raw`^(?:\p{Lu}\.\s*-?)+\s*(${NAME})`, "u");
// Vancouver: "Vaswani A, Shazeer N" hoặc "Zhu N, Zhang D"
// Cả danh sách tác giả đứng đầu, kiểu Vancouver ("Russell S, Norvig P. ") hoặc IEEE ("S. Russell and P. Norvig, ")
const LEADING_AUTHORS = new RegExp(
  String.raw`^(?:(?:${NAME}(?:[\s-]${NAME})? \p{Lu}{1,3}, )*${NAME}(?:[\s-]${NAME})? \p{Lu}{1,3}\. (?=["“]?\p{L}{2})|(?:(?:\p{Lu}\.[\s-]?)+${NAME}(?:, and |, | and ))+(?=["“]?\p{L}{2}))`,
  "u",
);
const AUTHOR_VANCOUVER = new RegExp(String.raw`^(${NAME})\s+\p{Lu}{1,3}\b`, "u");

// Năm trong ngoặc kiểu APA: (2017), (2017a), (2020, March 3)
// Phải là một năm có thật: "171(4356)" trong kiểu Vancouver là số kỳ
const APA_YEAR = /\(((?:1[5-9]|20)\d\d)[a-z]?(?:,[^)]{0,30})?\)/;
// Sách kiểu MLA: tên đầy đủ của tác giả, tên sách, rồi nhà xuất bản và năm ở cuối. Không có số tập, số trang
const MLA_BOOK = new RegExp(
  String.raw`^${NAME}(?:[\s-]${NAME})?, ${NAME}(?: ${NAME}| \p{Lu}\.)*(?:,? and ${NAME}(?: ${NAME}| \p{Lu}\.)*|, et al)?\.? ([*_]?\p{Lu}[^.?!"“”]{2,150})\. ((?:\d{1,2}(?:st|nd|rd|th) ed\., )?\p{Lu}(?:[^.\d"“”]|(?<=(?:^|[\s.])\p{Lu})\.){2,60}, (?:1[5-9]|20)\d\d)\.?$`,
  "u",
);
// Trang web không ghi ngày: (n.d.)
const NO_YEAR = /\(n\.?\s?d\.?\)/i;
const ANY_YEAR = /\b(1[89]\d\d|20\d\d)[a-z]?\b/;

function stripLinks(s: string) {
  return s
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\bdoi:\s*\S+/gi, " ")
    .replace(/\b10\.\d{4,9}\/\S+/g, " ")
    .replace(/\barxiv:\s*\S+/gi, " ")
    .replace(/\bpmid:?\s*\d+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// "(7th ed.)", "(Vol. 2)", "(Report No. 12)", "(J. Smith, Trans.)" sau tên sách hay báo cáo: không thuộc về tên
const TITLE_EXTRA =
  /\s*\((?:(?:\d{1,2}(?:st|nd|rd|th)(?: \p{L}+)?|rev(?:ised)?\.?(?:,? (?:and|&) \p{L}+)?|international|global) (?:ed|edn|edition)\b|vols?\. ?\d|(?:[\p{L}/]+ ){0,3}(?:report|publication|document|catalogue|cat\.|paper) no\.|[^()]*, trans\.)[^()]*\)[\s.,;:]*$|,\s*\d{1,2}(?:st|nd|rd|th) edn?\.?$/iu;

// Các cặp ngoặc kép, thẳng hay cong, kể cả cặp nằm trong cặp khác: "On "writer's block"".
// Ngoặc thẳng là ngoặc mở khi đứng sau khoảng trắng và ngay trước chữ
function quotePairs(s: string): { open: number; close: number }[] {
  const pairs: { open: number; close: number }[] = [];
  const stack: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (!/["“”„]/.test(s[i])) continue;
    const afterGap = i === 0 || /[\s([*_'‘/—–-]/.test(s[i - 1]) || stack.at(-1) === i - 1;
    const opens = s[i] !== "”" && afterGap && /[^\s,.;:!?)\]”]/.test(s[i + 1] ?? " ");
    if (opens || (!stack.length && afterGap)) stack.push(i);
    else if (stack.length) pairs.push({ open: stack.pop()!, close: i });
  }
  return pairs.sort((a, b) => a.open - b.open);
}

// Bỏ dấu câu và ngoặc bao quanh tên, nhưng giữ dấu ngoặc kép có nửa kia nằm trong tên: 'a case of "writer's block"'
function trimTitle(t: string): string {
  let start = t.match(/^[\s"“”„'‘’*_]*/)![0].length;
  let end = t.length - t.slice(start).match(/[\s"“”'‘’*_,.;:]*$/)![0].length;
  for (const { open, close } of quotePairs(t)) {
    if (open >= start && open < end && close === end) end++;
    if (close >= start && close < end && open === start - 1) start--;
  }
  return t.slice(start, end);
}

function cleanTitle(t: string | undefined): string | undefined {
  const s = trimTitle(t?.replace(TITLE_EXTRA, "") ?? "")
    .replace(/\s*\[[^\]]*\]\s*$/, "") // [Preprint], [Conference presentation]
    .trim();
  return s && s.split(" ").length >= 2 && s.length >= 8 ? s : undefined;
}

// Câu đầu tiên của chuỗi: hết ở "?", "!" hoặc ". " (không dừng ở chữ viết tắt một chữ cái như "J. ").
// "(5th ed.)." cũng là hết câu, dù trước dấu ngoặc đã có dấu chấm
function firstSentence(s: string): string {
  // Dấu chấm ở giữa câu trích thì chưa hết câu: “I can’t write. Help”: A study of...
  let masked = s;
  for (const { open, close } of quotePairs(s)) {
    masked = masked.slice(0, open) + masked.slice(open, close).replace(/[.?!](?=\s)/g, "x") + masked.slice(close);
  }
  const m = masked.match(/^.+?(?:[?!](?=[\s"“”'‘’*_]|$)|(?:[^\s.]{2}|\.\))(?=\.(?:\s|$)))/);
  let first = m ? s.slice(0, m[0].length) : s;
  // "... in the U.S. American Journal of Medicine, 53(1)": từ đó tới số tập không còn dấu chấm nào, nên tên bài hết ở "U.S."
  const short = s.match(/^.+?(?<![\p{L}.])(?:\p{Lu}\.){2,}(?=\s+[*_]?\p{Lu}[^.?!]{2,100},[*_\s]*\d{1,3}\s*[*_]?[(,])/u)?.[0];
  if (short && short.length < first.length) return short.trim();
  // 'What is "writer's block?" Journal...': dấu ngoặc đóng thuộc về câu vừa hết
  if (/[?!]$/.test(first) && quotePairs(s).some((q) => q.close === first.length)) first = s.slice(0, first.length + 1);
  // Dấu chấm nằm trong ngoặc chưa đóng thì chưa hết câu: "Life after treatment (NIH Publication No. 18-2424)."
  if (first.lastIndexOf("(") > first.lastIndexOf(")")) {
    const close = s.indexOf(")", first.length);
    if (close > 0 && close - first.length < 80 && /^\)(?:[.?!]|\s*$)/.test(s.slice(close))) return s.slice(0, close + 1).trim();
  }
  return first.trim();
}

// Phần đứng sau tên bài: "In Proceedings of...", "Journal of...", "Nature, 521(7553)"
const CONTAINER = /^In:?\s+(?:the\s+)?\p{Lu}|\b(?:Journal|Proceedings|Annals|Transactions)\b|,\s*\d|\d\s*\(|\(\d/u;

// Tên bài ở đầu chuỗi. Tên có thể có câu hỏi ở giữa ("ChatGPT for good? On opportunities and..."),
// nên sau "?" hoặc "!" phải xem câu kế tiếp còn là tên bài hay đã sang tên tạp chí:
// còn là tên bài khi nó không giống nơi đăng, và sau nó vẫn còn một câu nữa (chính là tên tạp chí).
function readTitle(s: string): { title?: string; shortTitle?: string } {
  const short = firstSentence(s);
  let end = short.length;
  while (/[?!]["”]?$/.test(s.slice(0, end))) {
    const rest = s.slice(end);
    const gap = rest.length - rest.trimStart().length;
    const next = firstSentence(rest);
    const after = rest.slice(gap + next.length).replace(/^[\s.]+/, "");
    if (!next || CONTAINER.test(next) || !/^[*_]?\p{L}/u.test(after)) break;
    end += gap + next.length;
  }
  const title = cleanTitle(s.slice(0, end));
  return end > short.length && title ? { title, shortTitle: cleanTitle(short) } : { title: cleanTitle(short) };
}

export function isAuthorList(s: string): boolean {
  // Toàn tên + chữ viết tắt: "Vaswani A, Shazeer N, Parmar N" hoặc "Smith, J., & Lee, K"
  const words = s.replace(/[,&;]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const initials = words.filter((w) => /^(?:\p{Lu}\.?){1,3}$/u.test(w) || /^(?:et|al\.?|and)$/i.test(w)).length;
  return initials / words.length >= 0.35;
}

// Chữ thường hay gặp trong danh sách tác giả hay tên tổ chức, nên không cho biết đó là tên bài
const NAME_WORDS = /^(?:and|et|al|of|the|for|in|on|de|van|von|der|den|da|di|du|le|la|y|eds?|editors?|by|và|của)$/;
// Sau tên bài mà gặp những chữ này thì đã sang phần nơi đăng, không còn là tên bài
const AFTER_TITLE =
  /^(?:vol|no|pp?|eds?|edited|available|retrieved|accessed|viewed|published|presented|paper|unpublished|working|master['’]?s|doctoral|phd|thesis|dissertation|preprint|blog|video|truy cập|luận [vá]n|tạp chí|số|tập|tr)(?![\p{L}\p{N}])|^\p{Ll}+\p{Lu}/u;

// Chữ đứng ngay trước ngoặc kép có thuộc về tên bài không? "authors" = đã thấy tác giả hoặc năm, nên phần sau ngoặc chắc hơn
function textBeforeQuote(before: string): { inTitle: boolean; authors: boolean; review?: boolean } {
  const paren = before.match(APA_YEAR) ?? before.match(NO_YEAR);
  const year = paren ?? before.match(ANY_YEAR);
  const endsClean = /[.,;]\s*[*_'‘]*$/.test(before) || !before.trim();
  if (year?.index !== undefined) {
    const lead = before.slice(year.index + year[0].length).replace(/^[\s.,:;)*_]+/, "");
    // [Review of the book "..."]: tên cần tìm nằm trong ngoặc kép
    if (lead.startsWith("[")) return { inTitle: false, authors: true, review: true };
    // "2020, May 3." là ngày, không phải tên bài
    const words = lead.replace(/^(?:\d{1,2} )?\p{Lu}\p{Ll}{2,8}\.?(?: \d{1,2})?[.,)\s]*$/u, (d) => (/\d/.test(d) ? "" : d));
    return { inTitle: /\p{L}/u.test(words) && Boolean(paren || !endsClean), authors: true };
  }
  if (endsClean) return { inTitle: false, authors: LEADING_AUTHORS.test(`${before}Aa`) };
  const lead = before.replace(LEADING_AUTHORS, "");
  if (lead !== before) return { inTitle: /\p{L}/u.test(lead), authors: true };
  // Không nhận ra tác giả: tên người và tổ chức gần như chỉ có chữ hoa, tên bài thì có chữ thường
  const chunks = before.trim().split(/\.\s+/);
  const last = chunks.at(-1)!;
  const lower = last.split(/\s+/).filter((w) => /^\p{Ll}/u.test(w) && !NAME_WORDS.test(w)).length;
  const inTitle = chunks.length > 1 ? lower >= 1 || /^(?:The|An?|On|How|Why|What|Is|Are)\b/.test(last) : lower >= 3;
  return { inTitle, authors: chunks.length > 1 };
}

// Sau ngoặc kép, tên bài có còn tiếp không: '"Writer's block" in students: A review. Journal...'
function continuesAfterQuote(inner: string, after: string, authors: boolean): boolean {
  const rest = after.trim();
  if (/\.$/.test(inner)) return false;
  if (/^,?\s*(?:["“]|(?:and|or|but|và|hoặc|hay)\s)/.test(rest)) return true;
  if (/^:/.test(rest)) return true;
  const text = rest.replace(/^(?:,|[—–-])\s*/, "");
  if (/,$/.test(inner) || !/^\p{L}/u.test(text) || AFTER_TITLE.test(text)) return false;
  // Phần còn lại của tên bài phải có một câu nữa theo sau, là nơi đăng
  const sentence = firstSentence(text);
  const next = text.slice(sentence.length).replace(/^[\s.]+/, "");
  const goesOn = /^[*_]?\p{L}/u.test(next) && !AFTER_TITLE.test(next.toLowerCase());
  if (/^\p{Ll}/u.test(text)) {
    // "in students" là tên bài, còn "in Smith, J. (ed.) Handbook of..." là nơi đăng
    if (/^(?:in|at|from|by|trong|tại)\s+[*_]?\p{Lu}/u.test(text)) return goesOn && !CONTAINER.test(sentence) && !/\beds?\b|\bconference\b|\bhandbook\b/i.test(sentence);
    return text === rest || goesOn;
  }
  // '"Fake News" Detection on Social Media. SIGKDD Explorations': chỉ tin khi phần trong ngoặc là một cụm ngắn
  return authors && goesOn && !/[?!]$/.test(inner) && inner.split(/\s+/).length <= 5 && !CONTAINER.test(sentence);
}

/**
 * Tên bài trong ngoặc kép, chỉ khi ngoặc bao trọn tên (MLA, IEEE, Chicago, Harvard).
 * partial = ngoặc chỉ bao một phần của tên: Upper, D. (1974). The unsuccessful self-treatment of a case of "writer's block".
 */
function readQuotedTitle(plain: string): { title?: string; partial?: boolean } {
  let end = -1;
  for (const { open, close } of quotePairs(plain)) {
    if (open < end) continue; // nằm trong cặp vừa xem
    end = close;
    const inner = plain.slice(open + 1, close).trim();
    const { inTitle, authors, review } = textBeforeQuote(plain.slice(0, open));
    if (inTitle || (!review && continuesAfterQuote(inner, plain.slice(close + 1), authors))) return { partial: true };
    if (inner.length >= 8) return { title: cleanTitle(inner) };
  }
  return {};
}

export function parseReference(raw: string): ParsedReference {
  const text = raw.trim().normalize("NFC"); // chữ dán từ PDF hay máy Mac có khi tách rời dấu
  const id = parsePaperId(text);
  let plain = stripLinks(text);

  // Vancouver trước, để "Page MJ, McKenzie JE" không bị đọc thành họ "Page MJ"
  const firstAuthor = (plain.match(AUTHOR_VANCOUVER) ?? plain.match(AUTHOR_COMMA) ?? plain.match(AUTHOR_INITIALS_FIRST))?.[1];

  let title: string | undefined;
  let shortTitle: string | undefined;
  let shortName: string | undefined;
  let before: string | undefined;
  let tail: string | undefined;
  let italicYear: number | undefined;
  // 1. Harvard, tên trong ngoặc đơn ngay sau năm: "Kozulin, A 1993, 'Literature as a psychological tool', ..."
  const single = plain.match(/\b\d{4}[a-z]?\)?[.,:]?\s*['‘](.{8,}?)['’](?=[,.]|$)/);
  // Tên trong ngoặc kép (IEEE, MLA, Chicago), trừ khi ngoặc kép nằm bên trong ngoặc đơn đó
  const quote = plain.search(/["“„]/);
  if (!single || (quote >= 0 && quote < single.index!)) {
    const quoted = readQuotedTitle(plain);
    title = quoted.title;
    // Kiểu Mỹ đặt dấu câu trong ngoặc ('... "writer's block." Journal'): đưa ra ngoài để thấy chỗ hết câu
    if (quoted.partial) plain = plain.replace(/([.,])(["”])(?=\s|$)/g, "$2$1");
  }
  if (!title) title = cleanTitle(single?.[1]);
  const inQuotes = Boolean(title);
  const apa = plain.match(APA_YEAR) ?? plain.match(NO_YEAR);
  if (apa?.index !== undefined) before = plain.slice(0, apa.index);
  // Mục trong bách khoa toàn thư, không ghi tác giả: "Plagiarism. (2024, May 2). In Wikipedia." Tên đứng trước năm
  if (!title && apa?.index !== undefined && before && !firstAuthor && /^[\s.,:]*In:? \p{Lu}/u.test(plain.slice(apa.index + apa[0].length))) {
    const name = before.replace(/^[*_\s]+|[*_\s.,]+$/g, "");
    title = cleanTitle(name);
    if (!title) shortName = name;
    tail = plain.slice(apa.index + apa[0].length);
    before = "";
  }
  // MLA, cả cuốn sách: "Orwell, George. Nineteen Eighty-Four. Secker & Warburg, 1949."
  const mla = !title && !shortName && apa?.index === undefined ? plain.match(MLA_BOOK) : null;
  if (mla) {
    title = cleanTitle(mla[1]);
    if (!title) shortName = mla[1].replace(/^[*_]+|[*_]+$/g, "");
    before = plain.slice(0, plain.indexOf(mla[1]));
    tail = mla[2];
  }
  // 2. APA / Harvard: ngay sau "(năm)."
  if (!title && !shortName && apa?.index !== undefined) {
    const rest = plain.slice(apa.index + apa[0].length).replace(/^[\s.,:]+/, "");
    ({ title, shortTitle } = readTitle(rest));
    if (!title && /^[*_]?\p{Lu}/u.test(rest)) {
      // Tên chỉ có một từ. Đừng lấy tên tác giả hay nhà xuất bản làm tên bài thay cho nó
      const name = firstSentence(rest);
      shortName = name.replace(TITLE_EXTRA, "").replace(/^[*_]+|[*_\s.,]+$/g, "");
      tail = rest.slice(name.length);
    }
  }
  // Harvard, tên sách in nghiêng: "Kahneman, D 2011, Thinking, fast and slow, Penguin, London"
  if (!title && !shortName) {
    const m = plain.match(/^([^()“"‘]{2,300}?) ((?:19|20)\d\d)[a-z]?, (?=[\p{Lu}\d*_"“])/u);
    title = m ? cleanTitle(harvardItalicTitle(plain.slice(m[0].length))) : undefined;
    if (title) {
      before = m![1];
      italicYear = Number(m![2]);
    }
  }
  // 3. Vancouver và kiểu khác: câu đầu tiên không phải danh sách tác giả
  if (!title && !shortName) {
    const sentences = plain.replace(LEADING_AUTHORS, "").split(/(?<=[^\s.]{2}[.?!])\s+/);
    const at = sentences.findIndex((s) => !isAuthorList(s) && s.split(" ").length >= 3);
    if (at >= 0) ({ title, shortTitle } = readTitle(sentences.slice(at).join(" ")));
  }

  // Năm: kiểu APA "(2017)" trước; nếu không có thì tìm SAU tên bài, vì tên bài có thể chứa năm
  // (ví dụ "... pneumonia in China, 2019. N Engl J Med. 2020;382")
  let yearMatch = plain.match(APA_YEAR);
  if (!yearMatch && title) {
    const at = plain.indexOf(title);
    if (at >= 0) yearMatch = plain.slice(at + title.length).match(ANY_YEAR);
  }
  yearMatch ??= plain.match(ANY_YEAR);
  const titleAt = title ? plain.indexOf(title) : -1;
  if (title && titleAt >= 0) tail = plain.slice(titleAt + title.length);
  const year = italicYear ?? (yearMatch ? Number(yearMatch[1]) : undefined);

  before = before?.replace(/[\s.,]+$/, "");
  return { raw: text, id, title, shortTitle, year, firstAuthor, firstAuthorName: firstAuthorName(plain), before, tail, quoted: inQuotes, shortName };
}

// ---------- So trích dẫn với bài tìm được ----------

export type Candidate = FirstAuthor & { doi: string; title: string; year?: number; journal?: string; type?: string };

// Thông tin người dùng dán đặt cạnh thông tin tìm được. differs = đúng chỗ làm nguồn bị cảnh báo
export type Compared = { field: "title" | "author" | "year" | "doi"; cited?: string; found?: string; differs: boolean };

export type MatchJudgement = {
  status: "found" | "check" | "not_found";
  score: number;
  notes: string[];
};

function sameAuthor(a: string | undefined, b: string | undefined): boolean | undefined {
  if (!a || !b) return undefined;
  const x = normalizeTitle(a).replace(/\s+/g, "");
  const y = normalizeTitle(b).replace(/\s+/g, "");
  if (!x || !y) return undefined;
  return x === y || x.endsWith(y) || y.endsWith(x);
}

// Tên trong trích dẫn và trong bản ghi, đúng như đem so với nhau
const authorNames = (ref: ParsedReference, c: Candidate) =>
  c.vietnameseAuthor ? { cited: ref.firstAuthorName ?? ref.firstAuthor, found: c.vietnameseAuthor } : { cited: ref.firstAuthor, found: c.firstAuthor };

function authorsMatch(ref: ParsedReference, c: Candidate): boolean | undefined {
  const { cited, found } = authorNames(ref, c);
  if (c.vietnameseAuthor) return cited ? sameVietnameseName(cited, c.vietnameseAuthor) : undefined;
  const same = sameAuthor(cited, found);
  // Tạp chí gửi tên lên Crossref bị đảo ("Vu" + "Thi Thuy Dung"), nên họ trong bản ghi có khi lại là tên
  if (same === false && c.plainVietnamese && ref.firstAuthorName) return sameVietnameseName(ref.firstAuthorName, c.plainVietnamese);
  return same;
}

export function yearsMatch(cited: number | undefined, found: number | undefined): boolean | undefined {
  if (!cited || !found) return undefined;
  // Lệch 1 năm là bình thường (bản online trước, bản in sau; preprint rồi mới xuất bản)
  return Math.abs(cited - found) <= 1;
}

// Độ giống giữa tên bài trong trích dẫn và tên bài tìm được
function refSimilarity(ref: ParsedReference, title: string): number {
  const main = titleSimilarity(ref.title ?? ref.raw, title);
  return ref.shortTitle ? Math.max(main, titleSimilarity(ref.shortTitle, title)) : main;
}

/** Bảng so sánh cho nguồn bị cảnh báo. undefined khi phần dán vào không đọc được gì để so (ví dụ chỉ dán DOI). */
export function compareDetails(ref: ParsedReference, c: Candidate): Compared[] | undefined {
  const title = ref.title ?? ref.shortName;
  const similarity = ref.title ? refSimilarity(ref, c.title) : title ? titleSimilarity(title, c.title) : 1;
  const names = authorNames(ref, c);
  const rows: Compared[] = [
    { field: "title", cited: title, found: c.title, differs: similarity < MATCH_THRESHOLD },
    { field: "author", ...names, differs: authorsMatch(ref, c) === false },
    { field: "year", cited: ref.year?.toString(), found: c.year?.toString(), differs: yearsMatch(ref.year, c.year) === false },
  ];
  return rows.some((r) => r.cited) ? rows.filter((r) => r.cited || r.found) : undefined;
}

// Tên bài, tác giả đầu và năm đều đọc được và đều khớp. Thiếu một trong ba thì chưa đủ để nói là đúng bài
export function sameDetails(ref: ParsedReference, c: Candidate): boolean {
  return Boolean(ref.title) && refSimilarity(ref, c.title) >= MATCH_THRESHOLD && authorsMatch(ref, c) === true && yearsMatch(ref.year, c.year) === true;
}

// Điểm của một kết quả tìm kiếm cho trích dẫn này: độ giống tên bài, cộng thêm khi năm và tác giả khớp
export function scoreCandidate(ref: ParsedReference, c: Candidate): number {
  const title = refSimilarity(ref, c.title);
  const bonus = (yearsMatch(ref.year, c.year) ? 0.05 : 0) + (authorsMatch(ref, c) ? 0.05 : 0);
  return title + bonus;
}

// Với sách, báo cáo, trang web: bản ghi tìm được có đúng là nguồn này không, hay chỉ trùng tên?
// Hay gặp nhất là bài điểm sách trên tạp chí, mang đúng tên cuốn sách nhưng của người khác viết.
// Trang web thì hay có tên rất chung ("Depression"), nên chỉ trùng tên thì chưa tính.
const WHOLE_WORK = /^(?:book|monograph|edited-book|reference-book|book-chapter|report)$/;
export function sameSource(ref: ParsedReference, c: Candidate, status: MatchJudgement["status"], isWebsite = false): boolean {
  if (status === "not_found") return false;
  if (authorsMatch(ref, c)) return true;
  if (isWebsite) return false;
  // Khác cả tác giả lẫn năm: hay là chương viết VỀ cuốn sách, mang đúng tên cuốn sách ("Nineteen Eighty-Four")
  if (authorsMatch(ref, c) === false && yearsMatch(ref.year, c.year) === false) return false;
  // Không so được tác giả: bản ghi phải là sách hay báo cáo, không phải một bài trên tạp chí
  if (!WHOLE_WORK.test(c.type ?? "") || refSimilarity(ref, c.title) < MATCH_THRESHOLD) return false;
  return status === "check" || yearsMatch(ref.year, c.year) === true;
}

// Đúng tên, đúng năm và đúng tác giả: không cần tìm thêm ở nơi khác
export function isCertain(ref: ParsedReference, c: Candidate): boolean {
  return refSimilarity(ref, c.title) >= 0.95 && yearsMatch(ref.year, c.year) === true && authorsMatch(ref, c) === true;
}

export function judgeMatch(ref: ParsedReference, c: Candidate | undefined, locale: Locale = "en"): MatchJudgement {
  const t = translator(locale);
  if (!c) return { status: "not_found", score: 0, notes: [] };
  const score = refSimilarity(ref, c.title);
  const year = yearsMatch(ref.year, c.year);
  const author = authorsMatch(ref, c);
  const names = authorNames(ref, c);
  const notes: string[] = [];
  if (year === false) {
    notes.push(
      t(
        `Year differs: the reference says ${ref.year}, the paper found is from ${c.year}.`,
        `Khác năm: trích dẫn ghi ${ref.year}, bài tìm được là năm ${c.year}.`,
      ),
    );
  }
  // "The forms of capital" (1986) in lại trong một tuyển tập năm 2018: năm trong trích dẫn vẫn có thể đúng
  if (year === false && author === true && score >= MATCH_THRESHOLD && /^book/.test(c.type ?? "") && c.year! > ref.year!) {
    notes.push(
      t(
        "This record may be a later reprint. If you used the earlier edition, keep your year.",
        "Bản ghi này có thể là bản in lại sau này. Nếu bạn dùng bản cũ thì giữ nguyên năm của bạn.",
      ),
    );
  }
  if (author === false) {
    notes.push(
      t(
        `First author differs: the reference says ${names.cited}, the paper found lists ${names.found}.`,
        `Khác tác giả đầu: trích dẫn ghi ${names.cited}, bài tìm được ghi ${names.found}.`,
      ),
    );
  }

  // Tên bài khớp hẳn, hoặc gần khớp nhưng năm VÀ tác giả đều khớp (khi không tách được tên bài)
  const titleOk = score >= MATCH_THRESHOLD || (score >= 0.75 && year === true && author === true);
  if (titleOk && year !== false && author !== false) return { status: "found", score, notes };
  if (score >= CLOSE_THRESHOLD) {
    if (!titleOk) notes.unshift(t("Title differs: only a paper with a similar title was found. It may not be your source.", "Khác tên bài: chỉ tìm thấy một bài có tên gần giống. Đây có thể không phải nguồn của bạn."));
    return { status: "check", score, notes };
  }
  return { status: "not_found", score, notes: [] };
}

// Cả tên trong trích dẫn nằm liền một mạch trong tên của bản ghi
function holdsWholeTitle(found: string, cited: string): boolean {
  const want = normalizeTitle(cited);
  return want.split(" ").length >= 4 && ` ${normalizeTitle(found)} `.includes(` ${want} `);
}

// Trích dẫn có DOI/arXiv/PMID: mã dẫn tới một bài có thật, nhưng có đúng là bài được trích không?
// (chatbot hay ghép một DOI có thật với một tên bài bịa)
export function judgeIdMatch(ref: ParsedReference, c: Candidate, locale: Locale = "en"): MatchJudgement {
  const t = translator(locale);
  const notes: string[] = [];
  const year = yearsMatch(ref.year, c.year);
  const author = authorsMatch(ref, c);
  const names = authorNames(ref, c);
  const code = ref.id?.kind === "arxiv" ? t("arXiv ID", "Mã arXiv") : ref.id?.kind === "pmid" ? t("PubMed ID", "Mã PubMed") : "DOI";
  if (ref.title) {
    const similar = refSimilarity(ref, c.title);
    // Báo cáo hay có tên rất dài trong bản ghi: "IPCC, 2023: Climate Change 2023: Synthesis Report. Contribution of Working Groups..."
    const score = similar < MATCH_THRESHOLD && year === true && author !== false && holdsWholeTitle(c.title, ref.title) ? MATCH_THRESHOLD : similar;
    if (score < CLOSE_THRESHOLD) {
      return {
        status: "check",
        score,
        notes: [
          t(
            `${code} leads to a different paper, not the one named in the reference. AI chatbots sometimes pair a real DOI with a made-up title.`,
            `${code} dẫn tới bài khác, không phải bài có tên trong trích dẫn. Chatbot AI đôi khi ghép một DOI có thật với một tên bài không có thật.`,
          ),
        ],
      };
    }
    if (score < MATCH_THRESHOLD) notes.push(t(`Title differs: it is only similar to the paper this ${code} leads to.`, `Khác tên bài: chỉ gần giống tên bài mà ${code === "DOI" ? code : code.replace("Mã", "mã")} này dẫn tới.`));
  }
  if (year === false) {
    notes.push(
      t(
        `Year differs: the reference says ${ref.year}, the paper is from ${c.year}.`,
        `Khác năm: trích dẫn ghi ${ref.year}, bài này là năm ${c.year}.`,
      ),
    );
  }
  if (author === false) {
    notes.push(
      t(
        `First author differs: the reference says ${names.cited}, the paper lists ${names.found}.`,
        `Khác tác giả đầu: trích dẫn ghi ${names.cited}, bài này ghi ${names.found}.`,
      ),
    );
  }
  return { status: notes.length ? "check" : "found", score: 1, notes };
}
