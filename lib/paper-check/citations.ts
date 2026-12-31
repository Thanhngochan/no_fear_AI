// So trích dẫn trong bài, ví dụ (Smith, 2020) hay [3], với danh sách nguồn ở cuối bài.
// Trả lời hai câu hỏi: trích dẫn nào không có trong danh sách, và nguồn nào có trong danh sách mà bài không nhắc tới.
//
// Chỉ có hàm thuần, không gọi mạng: mọi thứ chạy trong trình duyệt của người dùng, bài viết không gửi đi đâu.
// Thanh bên Google Docs dùng chính file này: sửa xong phải chạy "npm run build:addon" (xem google-docs-addon/README.md).
import { translator, type Locale } from "../i18n";
import { cleanLines } from "./clean-paste";
import { normalizeTitle } from "./match";
import { cleanReference, isAuthorList, NUMBERING } from "./references";

// Một đoạn văn trong bài. "at" là vị trí đoạn trong Google Docs; trên web không cần.
export type BodyPart = { text: string; at?: number };

// part, start, end: chỗ trích dẫn nằm trong bài, để lấy ra cả câu (sentences.ts)
export type Place = { raw: string; before: string; after: string; at?: number; part: BodyPart; start: number; end: number };

export type Entry = {
  index: number;
  raw: string;
  number?: number;
  // Tác giả đầu và cả phần tác giả, đã bỏ dấu và viết thường để so
  first: string;
  lead: string;
  authors: string;
  authorCount: number;
  acronym: string;
  years: string[];
  // Biết chắc năm và phần tác giả nằm ở đâu (APA, Harvard), hay chỉ đoán (Vancouver, IEEE, MLA)
  dated: boolean;
  label: string;
};

export type IssueKind = "missing" | "year" | "letter" | "spelling" | "coauthor" | "order" | "ambiguous";

export type Issue = {
  kind: IssueKind;
  label: string;
  // Nguồn trong danh sách có liên quan: nguồn gần giống nhất, hoặc các nguồn cùng khớp
  entries: Entry[];
  // false: có thể chỉ là một năm trong ngoặc, ví dụ "Hiệp định Paris (2015)", không phải trích dẫn
  sure: boolean;
  places: Place[];
};

export type CitationStyle = "author-date" | "numeric" | "author-page" | "none";

export type CitationReport = {
  style: CitationStyle;
  entries: Entry[];
  // Số trích dẫn khác nhau, và bao nhiêu trong đó khớp hoàn toàn
  cited: number;
  matched: number;
  missing: Issue[];
  check: Issue[];
  uncited: { entry: Entry; nameInText: boolean }[];
  // Mỗi nguồn được trích, và mọi chỗ trong bài trích nguồn đó
  links: { entry: Entry; places: Place[] }[];
};

// ---------- Tách bài và danh sách nguồn ----------

// Số thứ tự của mục: "5.", "2.1", "VI.", "a)"; hoặc dấu của Markdown: "## ", "**"
const SECTION_NUMBER = String.raw`^[#*_\s]*(?:(?:\d+(?:\.\d+)*[.):]?|[ivxl]+[.):]?(?=\s)|[ivxl]+[.):]|[a-h][.)])\s*)?[*_]*`;
export const LIST_HEADING = new RegExp(
  SECTION_NUMBER +
    String.raw`(?:references?(?: list| cited)?|list of references|reference list|(?:selected )?bibliography|works cited|literature cited|sources|(?:danh (?:mục|sách)\s+)?(?:các\s+)?tài liệu tham khảo)(?:\s*\([^)]{0,40}\))?[*_]*\s*[:.]?\s*[*_]*$`,
  "i",
);
export const APPENDIX = new RegExp(SECTION_NUMBER + String.raw`(?:appendix|appendices|phụ lục)(?![\p{L}\d])`, "iu");
// Tên nhóm trong danh sách nguồn của bài tiếng Việt: "Tài liệu tiếng Việt", "II. Tiếng Anh"
const LIST_GROUP = new RegExp(SECTION_NUMBER + String.raw`(?:tài liệu\s+)?(?:tiếng (?:việt|anh|pháp|nga|trung)|trong nước|nước ngoài)\s*:?$`, "i");
const MIN_REFERENCE = 15;

// NFC: chữ dán từ PDF hay máy Mac có khi tách rời dấu. cleanLines: bỏ markdown, logo và tên trang khi dán từ ChatGPT
export const toLines = (text: string) =>
  cleanLines(
    text
      .normalize("NFC")
      .replace(/[\u200b\ufeff]/g, "")
      .replace(/\r\n?|[\v\u2028]/g, "\n")
      .split("\n"),
  );

// Chữ dán từ PDF bị ngắt ở cuối mỗi dòng in; chữ dán từ Word hay Google Docs thì mỗi dòng là cả một đoạn
function isWrapped(all: string[]): boolean {
  const full = all.map((l) => l.trim()).filter(Boolean);
  if (full.length < 3 || full.some((l) => l.length > 200)) return false;
  const ended = full.filter((l) => /[.?!:;)\]”"’'\d/]$/.test(l) || /https?:\/\/\S+$/.test(l)).length;
  return ended / full.length < 0.7;
}

// Link bị ngắt giữa chừng: dòng trên kết thúc bằng "/", "-", "_"; hoặc dòng dưới chỉ còn một mẩu mã có chữ số
const OPEN_LINK = /(?:https?:\/\/|\b10\.\d{4,9}\/)\S*$/;
// Nhiều link đầy đủ cũng kết thúc bằng "/", nên dòng dưới phải giống một mẩu link, không phải đầu một nguồn mới
const LINK_PIECE = /^(?:[\p{Ll}\d%]\S*(?:\s|$)|[\w%][^\s,]*$)/u;
export const isCutLink = (a: string, b: string) =>
  OPEN_LINK.test(a) &&
  (/[/\-_]$/.test(a) ? LINK_PIECE.test(b) && !STARTS_REFERENCE.some((r) => r.test(b)) : !/[.,;]$/.test(a) && /^(?=\S*\d)[\w./()-]+$/.test(b));

export function joinLines(a: string, b: string): string {
  if (isCutLink(a, b)) return a + b;
  return /\p{L}-$/u.test(a) && /^\p{Ll}/u.test(b) ? a.slice(0, -1) + b : `${a} ${b}`;
}

/** Tách cả bài thành phần viết và danh sách nguồn (mục References cuối cùng). list = null: không thấy mục đó. */
export function splitDocument(text: string): { body: BodyPart[]; list: string | null } {
  const all = toLines(text);
  let start = -1;
  all.forEach((l, i) => {
    if (LIST_HEADING.test(l.trim()) && all.slice(i + 1).some((x) => x.trim().length >= MIN_REFERENCE)) start = i;
  });
  if (start < 0) return { body: readBody(all), list: null };
  let end = all.findIndex((l, i) => i > start && l.trim().length < 80 && APPENDIX.test(l.trim()));
  if (end < 0) end = all.length;
  return {
    body: [...readBody(all.slice(0, start)), ...readBody(all.slice(end))],
    list: all.slice(start + 1, end).join("\n"),
  };
}

export function readBody(all: string[]): BodyPart[] {
  if (!isWrapped(all)) return all.filter((l) => l.trim()).map((text) => ({ text }));
  const out: string[] = [];
  let open = false;
  for (const l of all) {
    const t = l.trim();
    if (t && open) out[out.length - 1] = joinLines(out[out.length - 1], t);
    else if (t) out.push(t);
    open = Boolean(t);
  }
  return out.map((text) => ({ text }));
}

export const NAME = String.raw`\p{Lu}[\p{L}\p{M}'’\-]+`;
export const PARTICLE = "(?:van|von|de|der|den|da|di|du|la|le|del|dos|ten|ter)";
const STARTS_REFERENCE = [
  NUMBERING,
  new RegExp(String.raw`^(?:${PARTICLE}\s+)*${NAME}(?:[\s-]${NAME}){0,2},\s*\p{Lu}`, "u"), // Smith, J.
  new RegExp(String.raw`^${NAME}\s+\p{Lu}{1,3}[,.]\s`, "u"), // Smith J,
  new RegExp(String.raw`^(?:\p{Lu}\.\s*-?)+\s*${NAME}`, "u"), // J. Smith
  /^\p{Lu}.{2,150}?\((?:\d{4}|n\.\s?d\.|in press)/u, // World Health Organization. (2020)
  /^\p{Lu}[^,.()\d]{2,100}\.?\s(?:19|20)\d\d[a-z]?[,.]/u, // World Health Organization 2020,
];
const CONTINUES = /^(?:\p{Ll}|https?:|doi:|10\.\d{4,9}\/|&|\(|\d{1,4}[-–(:,])/u;
const LOWERCASE_SURNAME = new RegExp(String.raw`^(?:${PARTICLE}\s+)+${NAME},`, "u");

/** Tách danh sách nguồn dán vào thành từng nguồn. Không giới hạn độ dài, vì không phải gửi đi đâu. */
export function splitList(text: string): string[] {
  return splitListAt(toLines(text)).map((i) => i.text);
}

/** Như splitList, kèm số thứ tự dòng mà mỗi nguồn bắt đầu. */
export function splitListAt(all: string[]): { text: string; line: number }[] {
  const wrapped = isWrapped(all);
  const out: { text: string; line: number }[] = [];
  let gap = false;
  for (const [line, l] of all.entries()) {
    const t = l.trim();
    if (!t) {
      gap = true;
      continue;
    }
    const prev = out[out.length - 1]?.text;
    let join = false;
    if (prev !== undefined && !NUMBERING.test(t) && !LOWERCASE_SURNAME.test(t)) {
      join = CONTINUES.test(t);
      if (wrapped && !gap) {
        // Danh sách tác giả dài bị ngắt giữa chừng, hoặc dòng không giống đầu một trích dẫn
        const unfinished = /(?:[,;&]|\band)$/.test(prev) || /\p{L}-$/u.test(prev);
        join ||= unfinished || !STARTS_REFERENCE.some((r) => r.test(t));
      }
    }
    if (join) out[out.length - 1].text = joinLines(prev, t);
    else out.push({ text: t, line });
    gap = false;
  }
  return out.filter(
    ({ text }) => cleanReference(text).length >= MIN_REFERENCE && !LIST_HEADING.test(text) && !LIST_GROUP.test(text) && /[.,\d]/.test(text),
  );
}

// ---------- Đọc danh sách nguồn ----------

const norm = normalizeTitle;
const words = (s: string) => s.split(" ").filter(Boolean);
const SMALL = new Set(["of", "the", "for", "and", "on", "in", "to", "de", "la", "va", "a", "an"]);

const YEAR = String.raw`(?:1[5-9]|20)\d\d`;
const NO_DATE = String.raw`n\.\s?d\.?|in press|forthcoming`;
const PAREN_YEAR = new RegExp(String.raw`\(\s*(?:c\.\s*)?(?:(${YEAR})([a-z])?(?:\s*[/–-]\s*(${YEAR}))?|(${NO_DATE}))(?:[-,\s][^)]{0,40})?\)`, "i");
const BARE_YEAR = new RegExp(String.raw`[\s,(](?:(${YEAR})([a-z])?|(n\.\s?d\.))(?=[,.:;]?(?:\s|$))`);

function noDate(s: string) {
  const x = s.toLowerCase().replace(/\s/g, "");
  return x.startsWith("n") ? "n.d." : s.toLowerCase();
}

function yearLabel(e: { years: string[] }) {
  return e.years[0] ?? "n.d.";
}

export function readEntry(raw: string, index: number): Entry {
  const number = raw.match(/^\s*[[(]?(\d{1,3})[\].)]+\s/)?.[1];
  const text = cleanReference(raw);
  const plain = text.replace(/https?:\/\/\S+|\bdoi:\s*\S+|\b10\.\d{4,9}\/\S+/gi, " ");

  const quote = plain.search(/[“"]/);
  const paren = plain.match(PAREN_YEAR);
  const bare = plain.match(BARE_YEAR);
  let head: string | undefined;
  let years: string[] = [];
  if (paren && (quote < 0 || paren.index! < quote)) {
    head = plain.slice(0, paren.index);
    years = paren[4] ? [noDate(paren[4])] : [paren[1] + (paren[2] ?? ""), ...(paren[3] ? [paren[3]] : [])];
  } else if (bare && (quote < 0 || bare.index! < quote)) {
    // Harvard không có ngoặc: "Smith, J 2020, ...". Trước năm chỉ được là tên, không được là cả một tên bài.
    const before = plain.slice(0, bare.index).trim();
    if (before && before.length < 400 && !/(?<!\bal)(?<=[^\s.]{2})\.\s+\S/.test(before)) {
      head = before;
      years = [bare[3] ? noDate(bare[3]) : bare[1] + (bare[2] ?? "")];
    }
  }
  const dated = head !== undefined;
  if (head === undefined) {
    if (quote > 0) head = plain.slice(0, quote);
    else {
      const sentences = plain.split(/(?<=[^\s.]{2}\.)\s+/);
      const names = sentences.findIndex((s) => !isAuthorList(s));
      head = sentences.slice(0, Math.max(1, names)).join(" ");
    }
    years = [...new Set(Array.from(plain.matchAll(new RegExp(String.raw`(?<![\d–-])${YEAR}[a-z]?(?![\d–-])`, "g")), (m) => m[0]))];
  }
  head = head.replace(/\((?:eds?|ed\. by|chủ biên|cb)\.?\)/gi, " ").replace(/[\s.,(]+$/, "").trim();

  // Tác giả đầu: "Smith, J." / "J. Smith" / "Smith J" / tên một tổ chức
  const person =
    head.match(new RegExp(String.raw`^([^,&]{2,60}?),\s*(?:\p{Lu}(?:[.\s,-]|$)|${NAME})`, "u"))?.[1] ??
    head.match(new RegExp(String.raw`^(?:\p{Lu}\.\s*-?)+\s*((?:${PARTICLE}\s+)*${NAME}(?:-${NAME})?)`, "u"))?.[1] ??
    head.match(new RegExp(String.raw`^(${NAME}(?:\s${NAME}){0,2})\s+\p{Lu}{1,3}(?:[,.]|$|\s+et\b|\s*&)`, "u"))?.[1];
  const org = head.replace(/[[(][^\])]*[\])]/g, " ");
  const name = person ?? org;
  const first = norm(name).replace(/^the /, "");
  const authors = norm(head);
  // Bỏ chữ cái đầu đứng trước họ ("A. N. Gomez") để so từ đầu chuỗi
  const lead = authors.replace(/^(?:\p{L} )+(?=\p{L}{2})/u, "").replace(/^the /, "");
  // Đếm tác giả: đủ để phân biệt "một", "hai" và "từ ba người trở lên"
  const initials = head.match(/\p{Lu}\.?(?:[\s-]?\p{Lu}\.?){0,3}(?=\s*(?:[,&;]|$|and\b))/gu)?.length ?? 0;
  const etAl = /\bet\.? al\b|\. \. \.|…/i.test(head);
  return {
    index,
    raw: text,
    number: number ? Number(number) : undefined,
    first,
    lead,
    authors,
    authorCount: person ? (etAl ? 99 : Math.max(1, initials)) : 1,
    acronym: person ? "" : words(first).filter((w) => !SMALL.has(w)).map((w) => w[0]).join(""),
    years,
    dated,
    label: `${name.trim().replace(/[.,]+$/, "")}${dated ? ` (${years[0]})` : ""}`,
  };
}

// ---------- Tìm trích dẫn trong bài ----------

type Found = {
  // Các cách hiểu phần tên, từ dài tới ngắn: "Recently Smith", "Smith"
  names: string[];
  // Chữ đứng ngay trước năm, để nhận ra tên có chữ thường ("Bộ Y tế") bằng cách so thẳng với danh sách
  before: string;
  years: string[];
  sure: boolean;
  place: Place;
};

const JOINER = /^(?:and|&|và|et|with)$/i;
const ET_AL = /[\s,]*(?:\bet\.?\s*al\b\.?|(?:\band|&|và)\s+(?:others|colleagues|(?:các\s+)?cộng sự|cs\b\.?|ctv\b\.?)|(?:,|\s)cộng sự|(?<=\s)cs\.)/giu;
const PREFIX =
  /^(?:[\s,;:()[\]–—-]+|(?:see(?: also| for example)?|e\.\s?g\.|i\.\s?e\.|cf\.|for (?:example|instance|a review)|such as|compare|but see|and|&|also|in|by|from|both|xem(?: thêm)?|ví dụ|chẳng hạn|theo|như|và)(?=[\s,:(])[\s,:]*)+/iu;
const LOCATOR =
  /[,:]?\s*\b(?:pp?|paras?|ch(?:ap)?|chapters?|sec(?:tion)?s?|figs?|figures?|tables?|vol|no|lines?|slides?|tr|trang|chương|bảng|hình)\b\.?\s*\d+(?:\s*[-–,]\s*\d+)*/giu;
const CITED_IN = /\b(?:as\s+)?(?:cited|quoted|discussed|referenced)\s+(?:in|by)\b|\bqtd\.?\s+in\b|(?:trích|dẫn)\s+(?:dẫn\s+)?(?:trong|theo|lại(?:\s+từ)?)/iu;
const PERSONAL = /personal communication|trao đổi cá nhân/i;
// Từ viết hoa đứng trước một năm nhưng không phải tên tác giả
const NOT_NAMES = new Set(
  ("january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec " +
    "spring summer autumn fall winter semester term trimester week quarter figure fig table appendix chapter section equation part phase version " +
    "study experiment usd aud vnd eur gbp since until circa year fy page volume issue thang nam hoc quy hinh bang chuong phan").split(" "),
);
// Từ mở đầu câu, đứng ngay trước tên tác giả
const OPENERS = new Set(
  ("in the as however while but and although though see both for when by since similarly moreover furthermore also additionally later recently " +
    "earlier yet thus therefore whereas like unlike according following from to if because after before then here this these that a an using " +
    "theo trong tuy nhung con nhu khi vi va ong ba gan day ngoai").split(" "),
);
const YEARS = new RegExp(String.raw`(?<![\d$€£–-]|\d[.,])(?:(${YEAR})([a-z])?(?:\s*/\s*(${YEAR}))?|(${NO_DATE}))(?![\p{L}\d]|\s?[–-]\s?\d|[.,]\d)`, "giu");

const blank = (s: string) => " ".repeat(s.length);

// Đi lùi từ cuối chuỗi, gom các từ có vẻ là tên tác giả. Trả về vị trí từng từ.
function namesBefore(text: string): { at: number; word: string }[] {
  const all = Array.from(text.matchAll(/\S+/g), (m) => ({ at: m.index, word: m[0] }));
  const out: typeof all = [];
  let joined = false;
  for (let i = all.length - 1; i >= 0 && out.length < 16; i--) {
    const { word } = all[i];
    const last = i === all.length - 1;
    const bare = word.replace(/^[“"‘'(\[]+|[,”"]+$/g, "");
    const isJoiner = JOINER.test(bare);
    const isEtAl = /^(?:al\.?|cs\.?|ctv\.?|others|colleagues|cộng|sự|các)$/iu.test(bare);
    const isName = /^\p{Lu}[\p{L}\p{M}'’.\-]*$/u.test(bare);
    const isSmall = /^(?:van|von|de|der|den|da|di|du|la|le|del|dos|ten|ter|of|for|the|on)$/.test(bare);
    if (!isJoiner && !isEtAl && !isName && !isSmall) break;
    // Dấu phẩy chỉ nằm trong tên khi đây là danh sách nhiều tác giả ("Smith, Lee, and Tran")
    if (!last && word.endsWith(",") && !joined) break;
    // Hết câu trước; trừ chữ cái đầu của tên ("J.") và "et al."
    if (!last && /\.$/.test(word) && !/^(?:\p{Lu}\.)+$/u.test(bare) && !/^(?:al|cs|ctv|St|Jr|Dr|Prof)\.$/.test(bare)) break;
    if (isJoiner || isEtAl) joined = true;
    out.unshift(all[i]);
    if (/^[“"(\[]/.test(word)) break;
  }
  const useless = (w: string) => /^(?:of|for|the|on)$/.test(w) || JOINER.test(w) || OPENERS.has(norm(w));
  while (out.length && useless(out[0].word.replace(/,$/, ""))) out.shift();
  return out;
}

// "Recently Smith" -> ["Recently Smith", "Smith"]. Không bỏ qua chữ "and": "Smith and Lee" phải giữ đủ hai người.
function variants(text: string, tokens: { at: number }[]): { at: number; name: string }[] {
  const out: { at: number; name: string }[] = [];
  for (const { at } of tokens) {
    const name = text.slice(at).trim();
    if (JOINER.test(name.split(/\s/)[0]) || /^(?:al|cộng)\b/iu.test(name)) break;
    if (/^(?:of|for|the|on)\s/.test(name)) continue;
    out.push({ at, name });
  }
  return out;
}

function place(part: BodyPart, start: number, end: number): Place {
  const { text } = part;
  while (/\s/.test(text[start] ?? "")) start++;
  let from = Math.max(0, start - 70);
  let to = Math.min(text.length, end + 45);
  if (from > 0) from += text.slice(from, start).search(/\s|$/);
  if (to < text.length) to = end + text.slice(end, to).replace(/\S*$/, "").length;
  return {
    raw: text.slice(start, end),
    before: (from > 0 ? "…" : "") + text.slice(from, start).trimStart(),
    after: text.slice(end, to).trimEnd() + (to < text.length ? "…" : ""),
    at: part.at,
    part,
    start,
    end,
  };
}

const GROUP = /\((?:[^()]|\([^()]{0,200}\)){1,800}\)|\[[^[\]]{1,800}\]/g;

function findAuthorDate(part: BodyPart): Found[] {
  const { text } = part;
  const out: Found[] = [];
  for (const group of text.matchAll(GROUP)) {
    if (/https?:|www\./i.test(group[0]) || !new RegExp(YEARS.source, "iu").test(group[0])) continue;
    // Che số trang bằng khoảng trắng, để vị trí các chữ khác không đổi
    const inner = group[0].slice(1, -1).replace(LOCATOR, blank);
    const base = group.index + 1;
    let names: string[] | null = null;
    let beforeYear = "";
    let sure = false;
    let startAt = base;

    // Bắt đầu bằng năm: tên nằm ngay trước ngoặc, "Smith (2020)"
    const lead = inner.match(/^\s*/)![0].length;
    const opening = inner.matchAll(YEARS).next().value;
    if (opening?.index === lead) {
      const before = text.slice(0, group.index);
      const stripped = before.replace(/['’]s?\s*$/, (s) => blank(s));
      const near = stripped.slice(-200);
      const found = variants(near, namesBefore(near));
      beforeYear = near;
      names = found.map((v) => v.name);
      startAt = group.index;
      if (found.length) {
        startAt = stripped.length - near.length + found[0].at;
        sure = /\bet al\b|[&]|\band\b|và|cộng sự/iu.test(names[0]) || group[0].length > opening[0].length + 5;
      }
    }

    let offset = 0;
    for (const segment of inner.split(";")) {
      const from = offset;
      offset += segment.length + 1;
      if (PERSONAL.test(segment)) continue;
      // "Freud, 1923, as cited in Smith, 2020": chỉ Smith cần có trong danh sách
      const secondary = segment.match(CITED_IN);
      let cur = 0;
      if (secondary) {
        cur = secondary.index! + secondary[0].length;
        names = null;
      }
      for (const y of segment.matchAll(YEARS)) {
        if (y.index < cur) continue;
        // "2000 people", "2020 report": số đếm hoặc năm nằm trong câu
        if (/^\s+(?!and\b|as\b|cited\b|in\b|và\b)\p{Ll}{2,}/u.test(segment.slice(y.index + y[0].length))) continue;
        const between = segment.slice(cur, y.index);
        const skip = between.match(PREFIX)?.[0].length ?? 0;
        const own = between.slice(skip).replace(/[\s,.:(\[]+$/, (s) => (/\bal\.|\.\p{Lu}\.$/u.test(between) ? s.replace(/[^.]/g, "") : ""));
        if (own.trim()) {
          const firstWord = norm(own).split(" ")[0];
          const namelike = /^(?:["“‘']?\p{Lu}|(?:van|von|de|der|da|di|du|la|le|del|al)[\s-])/u.test(own) && !/[=<>%$]|\d{4,}/.test(own);
          const tail = variants(own, namesBefore(own));
          if (NOT_NAMES.has(firstWord) || (!namelike && !tail.length)) {
            names = null;
            cur = y.index + y[0].length;
            continue;
          }
          names = [...new Set([...(namelike && words(own).length <= 16 ? [own.trim()] : []), ...tail.map((v) => v.name)])];
          beforeYear = own;
          startAt = base + from + cur + skip + (namelike ? 0 : tail[0].at);
          sure = /,\s*$/.test(between) || /\bet al\b|&|\band\b|và|cộng sự/iu.test(own) || /^\s*[,:]\s*\S/.test(segment.slice(y.index + y[0].length));
        }
        cur = y.index + y[0].length;
        if (!names || (names.length && NOT_NAMES.has(norm(names[0]).split(" ")[0]))) continue;
        // Năm đứng một mình sau tên ("Smith, 2019, 2020"): vẫn là tác giả đó
        const end = base + from + cur;
        const start = Math.min(startAt, end - y[0].length);
        out.push({
          names,
          before: beforeYear,
          years: y[4] ? [noDate(y[4])] : [y[1] + (y[2] ?? "").toLowerCase(), ...(y[3] ? [y[3]] : [])],
          sure,
          place: place(part, start, start < group.index ? Math.max(end, group.index + group[0].length) : end),
        });
      }
    }
  }
  return out;
}

function findNumbers(part: BodyPart, open: "[" | "("): { numbers: number[]; place: Place }[] {
  const re = open === "[" ? /\[([^[\]]{1,80})\]/g : /\(([^()]{1,80})\)/g;
  const out: { numbers: number[]; place: Place }[] = [];
  // "[3]–[5]" cũng là "[3–5]"
  const text = part.text.replace(/\](\s*[-–—]\s*)\[(?=\d)/g, (_, dash: string) => ` ${dash} `);
  for (const m of text.matchAll(re)) {
    const inner = m[1].replace(LOCATOR, "").trim();
    if (!/^\d{1,3}(?:\s*[-–—,;]\s*\d{1,3})*$/.test(inner)) continue;
    const numbers: number[] = [];
    for (const piece of inner.split(/[,;]/)) {
      const [a, b] = piece.split(/[-–—]/).map(Number);
      if (b && b > a && b - a < 100) for (let n = a; n <= b; n++) numbers.push(n);
      else if (a) numbers.push(a);
    }
    if (numbers.length) out.push({ numbers, place: place(part, m.index, m.index + m[0].length) });
  }
  return out;
}

// MLA: "(Smith 45)" hoặc ("Tên bài" 12), không có năm
function findAuthorPage(part: BodyPart): Found[] {
  const out: Found[] = [];
  for (const m of part.text.matchAll(/\((?:see |qtd\. in )?((?:\p{Lu}|["“])[^()\d]{1,80}?),?\s+\d{1,4}(?:\s*[-–,]\s*\d{1,4})*\)/gu)) {
    if (NOT_NAMES.has(norm(m[1]).split(" ")[0])) continue;
    out.push({ names: [m[1].trim()], before: "", years: [], sure: true, place: place(part, m.index + 1, m.index + m[0].length - 1) });
  }
  return out;
}

// ---------- So hai bên ----------

type Names = { whole: string; first: string; others: string[]; etAl: boolean; acronyms: string[] };

function readNames(text: string): Names {
  const acronyms = Array.from(text.matchAll(/[[(]\s*(\p{Lu}[\p{Lu}\p{L}\d&-]{1,11})\s*[\])]?/gu), (m) => norm(m[1]));
  let s = text.replace(/[[(][^\])]*[\])]?/g, " ");
  const etAl = new RegExp(ET_AL.source, "iu").test(s);
  s = s.replace(ET_AL, " ").replace(/['’]s\b|['’](?=\s|$)/g, "");
  const whole = norm(s).replace(/^the /, "");
  const parts = s
    .split(/\s*(?:,|&|\band\b|\bvà\b)\s*/u)
    .map((p) => p.replace(/^(?:\p{Lu}\.[\s-]?)+(?=\p{L})/u, "").replace(/(?:[\s-]?\b\p{Lu}\.)+$/u, "").trim())
    .filter((p) => p && !/^\p{Lu}\.?$/u.test(p))
    .map(norm)
    .filter(Boolean);
  const [first = whole, ...others] = parts;
  return { whole, first: first.replace(/^the /, ""), others, etAl, acronyms };
}

// Số lỗi gõ giữa hai tên; đảo hai chữ cạnh nhau ("Garcai") tính là một lỗi
function distance(a: string, b: string): number {
  for (let i = 0; i + 1 < a.length && a.length === b.length; i++) {
    if (a[i] !== b[i]) return a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2) === b ? 1 : levenshtein(a, b);
  }
  return levenshtein(a, b);
}

function levenshtein(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

const noParticles = (s: string) => s.replace(new RegExp(`^(?:${PARTICLE} )+`), "");
const has = (text: string, name: string) => ` ${text} `.includes(` ${name} `);

// 3 = đúng tên, 2 = phần đầu của tên (tên tổ chức viết gọn, tên viết tắt), 1 = gần giống (lỗi gõ), 0 = khác
function sameFirst(c: Names, e: Entry, acronyms: Map<string, string>): 0 | 1 | 2 | 3 {
  const full = c.others.length ? [c.whole, c.first] : [c.first, c.whole];
  for (const name of full) if (name && (name === e.first || noParticles(name) === noParticles(e.first))) return 3;
  for (const name of full) if (name.length > 1 && e.lead.startsWith(`${name} `)) return 2;
  for (const a of [...c.acronyms, ...(/^\S{2,8}$/.test(c.whole) ? [c.whole] : [])]) {
    if (a.length > 1 && (a === e.acronym || (acronyms.has(a) && e.lead.startsWith(acronyms.get(a)!)))) return 2;
  }
  const n = Math.min(c.first.length, e.first.length);
  if (n >= 5 && distance(c.first, e.first) <= (n >= 9 ? 2 : 1)) return 1;
  return 0;
}

const base = (y: string) => y.replace(/[a-z]$/, "");

function sameYear(c: string[], e: Entry): "yes" | "letter" | "no" {
  if (c.some((y) => e.years.includes(y))) return "yes";
  if (c.some((y) => /^\d/.test(y) && e.years.some((x) => base(x) === base(y)))) return "letter";
  return "no";
}

// Tên viết tắt mà bài tự giải thích: "World Health Organization (WHO)"
function readAcronyms(body: BodyPart[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const { text } of body) {
    for (const m of text.matchAll(/((?:\p{Lu}[\p{L}'’-]+|of|the|for|and|on)(?:\s+(?:\p{Lu}[\p{L}'’-]+|of|the|for|and|on)){1,9})\s*[[(](\p{Lu}[\p{Lu}\d]{1,9})\b/gu)) {
      const short = norm(m[2]);
      const long = words(norm(m[1]));
      // Lấy đúng số từ ứng với chữ viết tắt, đếm từ cuối lên
      for (let i = 0; i < long.length; i++) {
        const tail = long.slice(i);
        if (tail[0][0] === short[0] && [tail, tail.filter((w) => !SMALL.has(w))].some((ws) => ws.map((w) => w[0]).join("") === short)) {
          out.set(short, tail.join(" ").replace(/^the /, ""));
          break;
        }
      }
    }
  }
  return out;
}

type Verdict = { kind: IssueKind | "ok"; entries: Entry[]; label: string };

// null: chỉ là một năm trong ngoặc, trước nó không có tên ai
function judge(f: Found, entries: Entry[], acronyms: Map<string, string>): Verdict | null {
  const reads = f.names.map(readNames);
  const year = (e: Entry) => (f.years.length ? sameYear(f.years, e) : "yes");
  const others = (c: Names, e: Entry) => has(e.authors, c.whole) || c.others.every((o) => has(e.authors, o));
  const label = (i: number) => `${f.names[i].replace(/\s+/g, " ").replace(/^[“"(\[]+|[,”"]+$/g, "")}${f.years.length ? `, ${f.years.join("/")}` : ""}`;

  for (let i = 0; i < reads.length; i++) {
    const c = reads[i];
    let fit = entries.filter((e) => sameFirst(c, e, acronyms) >= 2 && year(e) === "yes" && others(c, e));
    if (!fit.length) continue;
    const narrow = (keep: (e: Entry) => boolean) => {
      const kept = fit.filter(keep);
      if (kept.length) fit = kept;
    };
    narrow((e) => sameFirst(c, e, acronyms) === 3);
    // "et al." là từ ba tác giả; "Smith & Lee" là hai; "Smith" là một
    if (c.etAl) narrow((e) => e.authorCount >= 3);
    else narrow((e) => e.authorCount === c.others.length + 1);
    const distinct = new Set(fit.map((e) => norm(e.raw))).size;
    return { kind: distinct > 1 ? "ambiguous" : "ok", entries: fit, label: label(i) };
  }
  // Tên tổ chức có chữ thường mà phần trên không đọc được: chữ trước năm có kết thúc bằng đúng tên trong danh sách không?
  const before = ` ${norm(f.before)}`;
  const whole = entries.filter((e) => e.dated && e.acronym.length > 1 && year(e) === "yes" && before.endsWith(` ${e.first}`));
  if (whole.length) return { kind: "ok", entries: whole, label: whole[0].label };
  if (!f.names.length) return null;

  const tests: [IssueKind, (c: Names, e: Entry) => boolean][] = [
    ["letter", (c, e) => sameFirst(c, e, acronyms) >= 2 && year(e) === "letter" && others(c, e)],
    ["coauthor", (c, e) => sameFirst(c, e, acronyms) >= 2 && year(e) === "yes"],
    ["spelling", (c, e) => sameFirst(c, e, acronyms) === 1 && year(e) === "yes"],
    ["order", (c, e) => e.dated && c.first.length > 1 && !e.acronym && has(e.authors, c.first) && year(e) === "yes" && others(c, e)],
    ["year", (c, e) => sameFirst(c, e, acronyms) >= 2 && e.years.length > 0 && others(c, e)],
  ];
  for (const [kind, test] of tests) {
    for (let i = 0; i < reads.length; i++) {
      const fit = entries.filter((e) => test(reads[i], e));
      if (fit.length) return { kind, entries: fit, label: label(i) };
    }
  }
  return { kind: "missing", entries: [], label: label(0) };
}

/** So trích dẫn trong bài với danh sách nguồn (mỗi phần tử của list là một nguồn). */
export function matchCitations(body: BodyPart[], list: string[]): CitationReport {
  const entries = list.map(readEntry);
  const dated = body.flatMap(findAuthorDate);
  const numbered = entries.length > 0 && entries.filter((e) => e.number).length / entries.length > 0.6;
  const brackets = body.flatMap((p) => findNumbers(p, "["));
  const empty: CitationReport = { style: "none", entries, cited: 0, matched: 0, missing: [], check: [], uncited: [], links: [] };

  if (brackets.length && (numbered || brackets.length > dated.length)) return byNumber(brackets, entries, numbered);
  if (numbered && dated.length < 3) {
    // Vancouver dạng "(1)". Danh sách đánh số mà bài gần như không có "(tên, năm)"
    const round = body.flatMap((p) => findNumbers(p, "("));
    if (round.length > dated.length) return byNumber(round, entries, numbered);
  }

  const acronyms = readAcronyms(body);
  let found = dated;
  let style: CitationStyle = "author-date";
  if (!dated.length || !dated.some((f) => f.sure || judge(f, entries, acronyms)?.kind === "ok")) {
    const pages = body.flatMap(findAuthorPage);
    if (pages.some((f) => judge(f, entries, acronyms)?.kind === "ok")) {
      found = pages;
      style = "author-page";
    }
  }
  if (!found.length) return empty;

  // Gộp các lần nhắc tới cùng một nguồn
  const groups = new Map<string, Verdict & { sure: boolean; places: Place[] }>();
  for (const f of found) {
    const v = judge(f, entries, acronyms);
    if (!v) continue;
    // "Smith & Lee, 2020" và "Smith and Lee (2020)" là một
    const key = v.kind === "ok" ? `ok|${v.entries[0].index}` : `${v.kind}|${norm(v.label).replace(/ and | va /g, " ")}`;
    const g = groups.get(key);
    if (g) {
      g.places.push(f.place);
      g.sure ||= f.sure;
    } else groups.set(key, { ...v, sure: f.sure, places: [f.place] });
  }
  const all = [...groups.values()];
  if (!all.length) return empty;
  const used = new Set(all.filter((g) => g.kind === "ok" || g.kind === "ambiguous").flatMap((g) => g.entries.map((e) => e.index)));

  const missing: Issue[] = [];
  const check: Issue[] = [];
  const related = new Set<number>();
  for (const { kind, label, entries: near, sure, places } of all) {
    if (kind === "ok") continue;
    // Khác năm mà nguồn kia đã được trích ở chỗ khác: nhiều khả năng đây là một nguồn thứ hai bị thiếu
    const free = near.filter((e) => !used.has(e.index));
    if (kind === "missing" || (kind === "year" && !free.length)) {
      missing.push({ kind: "missing", label, entries: near, sure, places });
      continue;
    }
    const shown = kind === "ambiguous" || !free.length ? near : free;
    for (const e of shown) related.add(e.index);
    check.push({ kind, label, entries: shown, sure: true, places });
  }
  missing.sort((a, b) => Number(b.sure) - Number(a.sure));

  const text = ` ${norm(body.map((p) => p.text).join(" "))} `;
  const uncited = entries
    .filter((e) => !used.has(e.index) && !related.has(e.index))
    .map((entry) => ({ entry, nameInText: entry.first.length > 2 && text.includes(` ${entry.first} `) }))
    // MLA hay nêu tên tác giả trong câu rồi chỉ ghi số trang, nên có tên trong bài là đủ
    .filter((u) => style !== "author-page" || !u.nameInText);
  const links = all.filter((g) => g.kind === "ok").map((g) => ({ entry: g.entries[0], places: g.places }));
  return { style, entries, cited: all.length, matched: links.length, missing, check, uncited, links };
}

function byNumber(found: { numbers: number[]; place: Place }[], entries: Entry[], numbered: boolean): CitationReport {
  const byNo = new Map(entries.map((e) => [numbered ? (e.number ?? e.index + 1) : e.index + 1, e]));
  const places = new Map<number, Place[]>();
  for (const f of found) for (const n of f.numbers) places.set(n, [...(places.get(n) ?? []), f.place]);
  const cited = [...places.keys()].sort((a, b) => a - b);
  const missing = cited
    .filter((n) => !byNo.has(n))
    .map((n): Issue => ({ kind: "missing", label: `[${n}]`, entries: [], sure: true, places: places.get(n)! }));
  return {
    style: "numeric",
    entries,
    cited: cited.length,
    matched: cited.length - missing.length,
    missing,
    check: [],
    uncited: [...byNo].filter(([n]) => !places.has(n)).map(([, entry]) => ({ entry, nameInText: false })),
    links: cited.flatMap((n) => (byNo.has(n) ? [{ entry: byNo.get(n)!, places: places.get(n)! }] : [])),
  };
}

// ---------- Câu giải thích, dùng chung cho web và thanh bên Google Docs ----------

export function explainIssue(issue: Issue, locale: Locale): string {
  const t = translator(locale);
  const names = issue.entries.map((e) => e.label).join("; ");
  switch (issue.kind) {
    case "missing":
      if (issue.entries.length) {
        return t(
          `Your list has ${names}, but not this year. Add this source, or correct the year.`,
          `Danh sách có ${names}, nhưng không có năm này. Bạn thêm nguồn này, hoặc sửa lại năm.`,
        );
      }
      return issue.sure
        ? t("No source in your list matches this. Add it to the list, or remove the citation.", "Không có nguồn nào trong danh mục khớp với trích dẫn này. Bạn thêm nguồn vào danh mục, hoặc bỏ trích dẫn.")
        : t("No source in your list matches this. If it is only a date and not a citation, ignore it.", "Không có nguồn nào trong danh mục khớp. Nếu đây chỉ là một mốc thời gian, không phải trích dẫn, bạn bỏ qua nhé.");
    case "year":
      return t(`The year is different. Your list has ${names}.`, `Khác năm. Danh sách ghi ${names}.`);
    case "letter":
      return t(`The letter after the year is different or missing. Your list has ${names}.`, `Chữ cái sau năm bị khác hoặc bị thiếu. Danh sách ghi ${names}.`);
    case "spelling":
      return t(`The name is spelled differently. Your list has ${names}.`, `Tên viết khác nhau. Danh sách ghi ${names}.`);
    case "coauthor":
      return t(`The first author and year match ${names}, but the other authors do not.`, `Tác giả đầu và năm khớp với ${names}, nhưng các tác giả còn lại thì không.`);
    case "order":
      return t(`This name is in your list, but not as the first author. Your list has ${names}.`, `Tên này có trong danh mục nhưng không phải tác giả đầu. Danh mục ghi ${names}.`);
    case "ambiguous":
      return t(
        `${issue.entries.length} sources in your list fit this citation. Make clear which one you mean, for example 2020a and 2020b.`,
        `Có ${issue.entries.length} nguồn trong danh mục cùng khớp với trích dẫn này. Bạn ghi rõ là nguồn nào, ví dụ 2020a và 2020b.`,
      );
  }
}
