// Tóm tắt (abstract) của bài tìm được, để người dùng tự xem bài có nói đúng điều mình trích không.
// Hàm thuần: chỉ đọc bản ghi đã tải về, không gọi thêm mạng và không tự kết luận bài đúng hay sai.
//
// Tóm tắt có thể có bản quyền, nên chỉ hiện khi nguồn cho phép:
// - Crossref: nhà xuất bản tự gửi lên để Crossref chia sẻ lại qua API công khai (điều khoản thành viên, mục 5).
//   https://www.crossref.org/documentation/retrieve-metadata/rest-api/rest-api-metadata-license-information/
// - arXiv: dữ liệu mô tả bài, gồm cả tóm tắt, là CC0. https://info.arxiv.org/help/api/tou.html
// - OpenAlex: chỉ đưa tóm tắt ở dạng bảng từ và vị trí "vì lý do pháp lý", nên chỉ ghép lại khi bài có giấy phép mở.
import { translator, type Locale } from "../i18n";
import { bareDoi, type CrossrefWork, type Fetched, type OpenAlexWork } from "./sources";

export type PaperAbstract = {
  text: string[]; // từng đoạn
  credit: string; // tóm tắt lấy từ đâu
};

// Dài hơn mức này thường không phải tóm tắt mà là cả phần đầu bài
const MAX_LENGTH = 4000;
const MIN_LENGTH = 60;

// Giấy phép cho phép đăng lại, kể cả khi trang có bán dịch vụ (vì vậy không có các loại "nc")
const OPEN_LICENSES: Record<string, string> = {
  "cc-by": "CC BY",
  "cc-by-sa": "CC BY-SA",
  cc0: "CC0",
  "public-domain": "public domain",
};

const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "−": "⁻", "–": "⁻",
};

function codePoint(n: number): string {
  return n > 31 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : " ";
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&") // trước tiên, vì Crossref hay có chữ bị mã hoá hai lần ("&amp;lt;")
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, h: string) => codePoint(parseInt(h, 16)))
    .replace(/&#(\d{1,7});/g, (_, d: string) => codePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

// "10<sup>-3</sup>" mà chỉ bỏ thẻ sẽ thành "10-3", tức là sai số liệu
const raise = (s: string) =>
  s.replace(/<sup\b[^>]*>([^<]*)<\/sup>/gi, (_, inner: string) =>
    /^[\d+\-−–\s]+$/.test(inner) ? Array.from(inner.trim(), (c) => SUPERSCRIPT[c] ?? c).join("") : inner,
  );

// Thẻ HTML còn sót lại sau khi giải mã. Chỉ bỏ thẻ quen thuộc, vì "<" cũng có thể là dấu bé hơn ("p < 0.05")
const LEFTOVER_TAG = /<\/?(?:i|b|u|em|strong|sub|sup|p|br|span|div|italic|bold|sc|title|sec)(?:\s[^<>]*)?\/?>/gi;

// Quanh chữ nghiêng hay có khoảng trắng thừa: "( <i>N</i> = 20)", "<i>Science</i> , this issue"
const tidy = (s: string) =>
  raise(decode(s))
    .replace(LEFTOVER_TAG, "")
    .replace(/\s+/g, " ")
    .replace(/([(\[]) /g, "$1")
    .replace(/ ([,;.)\]])(?=[\s,;.)]|$)/g, "$1")
    .trim();

// Chữ "Abstract" nhà xuất bản để ngay đầu đoạn. Giữ nguyên "Abstract Expressionism..." hay "Summary statistics..."
const LABEL =
  /^(?:(?:[Aa]bstract|ABSTRACT|[Ss]ummary|SUMMARY)\s*[.:—–]\s*|(?:ABSTRACT|SUMMARY)\s+|(?:Abstract|Summary)\s+(?=(?:The|This|These|We|In|Background|Objectives?|Aims?|Purpose|Introduction)\b))/;
const ONLY_LABEL = /^(?:abstract|summary|graphical abstract)[.:]?$/i;
const PLACEHOLDER = /^(?:\[?no abstract|(?:an )?abstract (?:is )?(?:not|un)\s?available|not available|n\/a\b)/i;

function finish(paragraphs: string[]): string[] | null {
  const text = paragraphs.filter((p) => p && !ONLY_LABEL.test(p));
  if (text.length) text[0] = text[0].replace(LABEL, "");
  if (text.join(" ").length < MIN_LENGTH || PLACEHOLDER.test(text[0])) return null;
  const out: string[] = [];
  let room = MAX_LENGTH;
  for (const p of text) {
    if (p.length > room) {
      const cut = p.slice(0, room).replace(/\s+\S*$/, "");
      if (cut) out.push(`${cut}…`);
      break;
    }
    out.push(p);
    room -= p.length;
  }
  return out;
}

const BREAK = "\u0001";
const HEADING = "\u0002";
// Số mũ, phân số, căn... mà chỉ bỏ thẻ thì thành số khác, nên cả công thức được thay bằng "[formula]"
const LAYOUT_MATH = /<(?:msup|msubsup|mfrac|msqrt|mroot|mtable|mover|munder|munderover)\b/i;

// Crossref: JATS XML, ví dụ <jats:sec><jats:title>Background</jats:title><jats:p>...</jats:p></jats:sec>
export function readJats(xml: string): string[] | null {
  const plain = xml
    // Bỏ tiền tố của thẻ. Mỗi nhà xuất bản đặt một kiểu: jats:p, mml:math, có nơi mỗi công thức một chữ (a:math, c:math)
    .replace(/<(\/?)[\w-]+:/g, "<$1")
    .replace(/<title\s*\/>/gi, "");
  const hasMathml = /<math\b/i.test(plain);
  const blocks = plain
    // Mỗi công thức hay có cả bản LaTeX lẫn MathML: chỉ giữ một
    .replace(/<tex-math\b[\s\S]*?<\/tex-math>/gi, hasMathml ? "" : "[formula]")
    .replace(/<annotation\b[\s\S]*?<\/annotation>/gi, "")
    .replace(/<math\b[\s\S]*?<\/math>/gi, (math) => (LAYOUT_MATH.test(math) ? "[formula]" : math.replace(/>\s+</g, "><")))
    .replace(/<title\b[^>]*>([\s\S]*?)<\/title>/gi, `${BREAK}${HEADING}$1${BREAK}`)
    .replace(/<\/?(?:p|sec|list|list-item|disp-formula|break)\b[^>]*>/gi, BREAK)
    .split(BREAK);
  const out: string[] = [];
  let heading = "";
  for (const block of blocks) {
    const text = tidy(raise(block.replace(HEADING, "")).replace(/<[^>]*>/g, ""));
    if (!text) continue;
    if (block.startsWith(HEADING)) {
      heading = ONLY_LABEL.test(text) ? "" : text.replace(/[\s.:]+$/, "");
    } else {
      out.push(heading ? `${heading}: ${text}` : text);
      heading = "";
    }
  }
  return finish(out);
}

// OpenAlex: { "Deep": [0], "learning": [1, 7] }
export function readInvertedIndex(index: Record<string, number[]>): string[] | null {
  const words = Object.entries(index).flatMap(([word, at]) => at.map((i) => [i, word] as const));
  words.sort((a, b) => a[0] - b[0]);
  return finish([tidy(words.map(([, word]) => word).join(" "))]);
}

export function paperAbstract(doi: string, cr: Fetched<CrossrefWork>, oa: Fetched<OpenAlexWork>, locale: Locale = "en"): PaperAbstract | null {
  const t = translator(locale);
  const deposited = cr.status === "ok" && cr.data.abstract ? readJats(cr.data.abstract) : null;
  if (deposited) {
    return { text: deposited, credit: t("Abstract supplied to Crossref by the publisher.", "Tóm tắt do nhà xuất bản gửi lên Crossref.") };
  }
  // OpenAlex có khi gộp preprint với bản đăng tạp chí: bản ghi của DOI khác thì giấy phép cũng có thể khác
  if (oa.status !== "ok" || !oa.data.abstract_inverted_index || bareDoi(oa.data.doi) !== doi.toLowerCase()) return null;
  const arxiv = /^10\.48550\/arxiv\./i.test(doi);
  const license = OPEN_LICENSES[oa.data.primary_location?.license ?? ""];
  if (!arxiv && !license) return null;
  const text = readInvertedIndex(oa.data.abstract_inverted_index);
  if (!text) return null;
  return {
    text,
    credit: arxiv
      ? t("Abstract from arXiv, via OpenAlex.", "Tóm tắt trên arXiv, lấy qua OpenAlex.")
      : t(`Abstract via OpenAlex. The paper's licence is ${license}.`, `Tóm tắt lấy qua OpenAlex. Giấy phép của bài: ${license}.`),
  };
}
