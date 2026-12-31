// Tách phần dán vào thành bài viết và danh sách nguồn. Chạy trong trình duyệt, không gọi mạng.
// Chỉ `references` mới được gửi đi kiểm tra. `body` không bao giờ rời khỏi máy người dùng, nên khi không chắc
// danh sách bắt đầu từ đâu thì trả về confidence "low", và trang phải hỏi người dùng trước khi gửi.
import { APPENDIX, isCutLink, joinLines, LIST_HEADING, readBody, splitListAt, toLines, type BodyPart } from "./citations";
import { dropNotes } from "./drop-notes";
import { isProse, looksLikeReference } from "./only-references";
import { cleanReference, MAX_LIST_LENGTH, MAX_REFERENCES, NUMBERING } from "./references";

export type SplitEssay = {
  body: BodyPart[];
  // Mọi mục trong danh sách nguồn, theo đúng thứ tự
  references: string[];
  // high: gửi được ngay. low: phải để người dùng xác nhận dòng bắt đầu
  confidence: "high" | "low";
  // Dòng bắt đầu danh sách (tính từ 0, theo toLines); null = không đoán được
  start: number | null;
};

// Dòng dẫn của chatbot đứng trên danh sách: "Here are some sources you can use:"
const isLeadIn = (text: string) => text.length < 200 && /:\s*[*_]*$/.test(text) && !/\d{4}/.test(text);

function endOfList(all: string[], from: number): number {
  const end = all.findIndex((l, i) => i > from && l.trim().length < 80 && APPENDIX.test(l.trim()));
  return end < 0 ? all.length : end;
}

// Phần đuôi của một nguồn: số tập, số trang, link, nhà xuất bản
const TAIL = /\d\s*\(\d|\b(?:pp?|vol|no|tr)\.\s*\d|\d\s?[-–]\s?\d|\b(?:press|publish\w*|journal|review|nxb|nhà xuất bản|tạp chí)(?![\p{L}])/iu;
const LINK = /https?:\/\/\S+|\bdoi:?\s*\S+|\b10\.\d{4,9}\/\S+/gi;
const YEAR = /(?<!\d)(?:1[89]|20)\d\d(?!\d)/;

/** Các nguồn trong danh sách. Nối thêm những dòng bị ngắt mà splitListAt chưa nhận ra: dòng không có tác giả và năm, chỉ là phần đuôi. */
function listItems(all: string[], from: number, to: number): { text: string; line: number }[] {
  const out: { text: string; line: number }[] = [];
  for (const { text, line } of splitListAt(dropNotes(all.slice(from, to)))) {
    const at = from + line;
    const prev = out[out.length - 1];
    const plain = text.replace(LINK, " ");
    const tail = !looksLikeReference(plain) && !NUMBERING.test(text) && !YEAR.test(plain) && plain.length < 200 && TAIL.test(plain) && !isProse(plain);
    // Có dòng trống ở giữa thì là hai mục khác nhau
    if (prev && all[at - 1].trim() && looksLikeReference(prev.text) && (tail || isCutLink(prev.text, text))) prev.text = joinLines(prev.text, text);
    else out.push({ text, line: at });
  }
  return out;
}

function cut(all: string[], bodyEnd: number, start: number, confidence: "high" | "low"): SplitEssay {
  const end = endOfList(all, start);
  return {
    // Phụ lục vẫn là bài viết: trích dẫn trong đó cũng được so, và cũng không được gửi đi
    body: [...readBody(all.slice(0, bodyEnd)), ...readBody(all.slice(end))].filter((p) => !LIST_HEADING.test(p.text.trim())),
    references: listItems(all, start, end).map((i) => i.text),
    confidence,
    start,
  };
}

/** startLine: dòng đầu tiên của danh sách do người dùng tự chọn. */
export function splitEssay(text: string, startLine?: number): SplitEssay {
  const all = toLines(text);
  if (startLine !== undefined) {
    const start = LIST_HEADING.test(all[startLine]?.trim() ?? "") ? startLine + 1 : startLine;
    return cut(all, startLine, start, "high");
  }

  // 1. Tiêu đề cuối cùng có nguồn ngay bên dưới. "References" trong mục lục thì bên dưới là mục khác hoặc bài viết
  for (let h = all.length - 1; h >= 0; h--) {
    if (!LIST_HEADING.test(all[h].trim())) continue;
    const items = listItems(all, h + 1, endOfList(all, h));
    const good = items.filter((i) => looksLikeReference(i.text)).length;
    const starts = good > 0 && (looksLikeReference(items[0].text) || (!isProse(items[0].text) && good * 2 >= items.length));
    if (starts) return cut(all, h, h + 1, "high");
  }

  // 2. Không có tiêu đề: cả ô là danh sách nguồn, hay danh sách nằm liền sau bài viết?
  const items = listItems(all, 0, endOfList(all, -1)).filter((i, n) => n > 0 || !isLeadIn(i.text));
  const kinds = items.map((i) => (looksLikeReference(i.text) ? 1 : isProse(i.text) ? -2 : -0.5));
  // Mục đầu không giống nguồn thì có thể là một câu trong bài, nên vẫn phải hỏi
  if (kinds[0] === 1 && kinds.filter((k) => k === 1).length * 2 > items.length && !kinds.includes(-2)) {
    return cut(all, 0, items[0].line, "high");
  }

  // 3. Đoán: chỗ mà từ đó tới cuối có nhiều nguồn nhất và ít câu văn nhất
  let best = 0;
  let start: number | null = null;
  let sum = 0;
  for (let i = items.length - 1; i >= 0; i--) {
    sum += kinds[i];
    if (kinds[i] === 1 && sum > 0 && sum >= best) {
      best = sum;
      start = items[i].line;
    }
  }
  if (start === null) return { body: readBody(all), references: [], confidence: "low", start: null };
  return cut(all, start, start, "low");
}

// ---------- Chia đợt để gửi ----------

// Mỗi lần dán: tối đa 4 đợt. OpenAlex miễn phí chỉ cho khoảng 1.000 lượt tìm mỗi ngày cho cả web
export const MAX_SOURCES = 4 * MAX_REFERENCES;

/**
 * Lớp chặn cuối trước khi gửi. send: các mục đúng là trích dẫn nguồn. held: các mục giữ lại trên máy.
 * allowed: những mục bị giữ lại mà người dùng đã xem và bấm cho gửi.
 */
export function pickSendable(references: string[], allowed: ReadonlySet<number> = new Set()): { send: number[]; held: number[]; over: number[] } {
  const ok: number[] = [];
  const held: number[] = [];
  references.forEach((r, i) => (allowed.has(i) || looksLikeReference(r) ? ok : held).push(i));
  return { send: ok.slice(0, MAX_SOURCES), over: ok.slice(MAX_SOURCES), held };
}

/** Chia thành từng đợt, vừa đủ số nguồn và số ký tự mà máy chủ nhận trong một lần. */
export function toBatches(references: string[], picked: number[]): number[][] {
  const out: number[][] = [];
  let size = 0;
  for (const i of picked) {
    const length = cleanReference(references[i]).length + 2;
    const last = out[out.length - 1];
    if (!last || last.length >= MAX_REFERENCES || size + length > MAX_LIST_LENGTH) {
      out.push([i]);
      size = length;
    } else {
      last.push(i);
      size += length;
    }
  }
  return out;
}

/** Nội dung gửi đi: mỗi khối (cách nhau một dòng trống) là một nguồn. */
export const batchText = (references: string[], batch: number[]) => batch.map((i) => cleanReference(references[i])).join("\n\n");
