// Đọc bản ghi của Crossref/OpenAlex thành một dạng chung (Source) để viết trích dẫn.
// Dùng chung cho mọi kiểu trích dẫn (cite-all.ts) và file cho Zotero (cite-bibtex.ts): luôn cùng một dữ liệu.
// Hàm thuần, không gọi mạng. Thiếu dữ liệu thì ghi vào `notes`, không tự đoán.
import type { Translate } from "../i18n";
import { cleanText, SMALL_WORDS, venueCase } from "./text";
import { isVietnameseText, looksSwapped, plainVietnameseName, readVietnameseNames, type RawName, type VietnameseName } from "./vietnamese";
import { crossrefName, openAlexName } from "./first-author";
import type { CrossrefPerson, CrossrefWork, DateParts, Fetched, OpenAlexWork } from "./sources";

// tổ chức: chỉ có family; suffix = "Jr."; given = tên đầy đủ, dùng cho MLA và file Zotero
// surnameFirst: bài tiếng Việt, tên in trên bài vốn đã để họ đứng trước (MLA không đảo và không thêm dấu phẩy)
export type Person = { family: string; initials: string; given?: string; suffix?: string; surnameFirst?: true };

export type Kind = "journal" | "chapter" | "conference" | "book" | "thesis" | "preprint";

export type Source = {
  kind: Kind;
  report?: boolean; // báo cáo: APA/Harvard viết như sách, Zotero có loại riêng
  authors: Person[];
  editors: Person[];
  year?: number;
  title: string;
  language?: string; // mã như "en", "fr": tên bài không phải tiếng Anh thì MLA giữ nguyên chữ hoa
  container?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  article?: string; // số bài, dùng khi tạp chí online không đánh số trang
  edition?: string;
  publisher?: string;
  place?: string;
  degree?: string;
  doi: string; // "" = không có DOI
  notes: string[];
};

// ---------- Tên người ----------

// "Yann" -> "Y", "Aidan N." -> "AN", "Jean-Pierre" -> "J-P", "SR" -> "SR"
export function initialsOf(given: string): string {
  return given
    .replace(/\./g, " ")
    .replace(/\s+-/g, "-")
    .split(/\s+/)
    .map((word) => {
      if (/^\p{Lu}{2,3}$/u.test(word)) return word; // đã là chữ viết tắt
      return word
        .split("-")
        .map((w) => w.match(/^[\p{Lu}\p{Lo}]/u)?.[0] ?? "")
        .filter(Boolean)
        .join("-");
    })
    .join("");
}

function fromCrossref(p: CrossrefPerson): Person | null {
  const family = cleanText(p.family);
  if (family) {
    const given = cleanText(p.given);
    const suffix = cleanText(p.suffix);
    return { family, initials: initialsOf(given), ...(given ? { given } : {}), ...(suffix ? { suffix } : {}) };
  }
  const name = cleanText(p.name);
  return name ? { family: name, initials: "" } : null;
}

const PARTICLES = new Set(["van", "von", "der", "den", "de", "da", "di", "du", "del", "della", "la", "le", "ten", "ter", "bin", "al"]);

// OpenAlex chỉ có tên đầy đủ: lấy từ cuối làm họ, kèm các từ nối đứng trước ("van der Berg")
export function splitFullName(name: string): Person | null {
  // "Youmans, Elizabeth M": có nơi ghi họ trước, ngăn bằng dấu phẩy
  const [, last, first] = cleanText(name).match(/^([^,]+),\s*([^,]+)$/) ?? [];
  if (first && !/^(?:Jr|Sr|[IVX]+)\.?$/i.test(first)) return { family: last, initials: initialsOf(first), given: first };
  const words = cleanText(name).split(" ").filter(Boolean);
  if (!words.length) return null;
  let at = words.length - 1;
  while (at > 1 && PARTICLES.has(words[at - 1])) at--;
  const given = words.slice(0, at).join(" ");
  return { family: words.slice(at).join(" "), initials: initialsOf(given), ...(given ? { given } : {}) };
}

const fromVietnamese = (n: VietnameseName): Person => ({ family: n.family, initials: initialsOf(n.given), ...(n.given ? { given: n.given } : {}) });

// Đọc cả danh sách tác giả. Tên Việt hay bị lưu đảo họ và tên hoặc gộp vào một ô (vietnamese.ts);
// tên không chắc thì giữ như cũ và thêm lời nhắc vào `notes`.
function readPeople<T>(list: T[], raw: (x: T) => RawName, plain: (x: T) => Person | null, title: string, notes: string[], t: Translate): Person[] {
  const raws = list.map(raw);
  const names = readVietnameseNames(raws, title);
  // Tên không dấu trong bài tiếng Anh: không tự đảo lại, chỉ nhắc
  const unsure = names.flatMap((n, i) => (n ? (n.sure ? [] : [n.full]) : looksSwapped(raws[i]) ? [plainVietnameseName(raws[i])!] : []));
  if (unsure.length) {
    notes.push(t(
        `The database does not make clear which word is the surname in: ${unsure.join("; ")}. Compare the names with the paper.`,
        `Cơ sở dữ liệu không cho biết rõ đâu là họ trong tên: ${unsure.join("; ")}. Bạn so lại tên với bài gốc nhé.`,
      ));
  }
  const surnameFirst = isVietnameseText(title) ? { surnameFirst: true as const } : {};
  return list.map((x, i) => (names[i]?.sure ? { ...fromVietnamese(names[i]), ...surnameFirst } : plain(x))).filter(present);
}

const present = <T>(x: T | null | undefined): x is T => x !== null && x !== undefined;

// ---------- Đọc dữ liệu ----------

const CROSSREF_KINDS: Record<string, Kind> = {
  "journal-article": "journal",
  "proceedings-article": "conference",
  "book-chapter": "chapter",
  "book-section": "chapter",
  "reference-entry": "chapter",
  book: "book",
  monograph: "book",
  "edited-book": "book",
  "reference-book": "book",
  report: "book", // cùng mẫu với ấn phẩm của cơ quan: tên in nghiêng, nơi xuất bản
  dissertation: "thesis",
  "posted-content": "preprint",
};

// Các loại bài đăng trên tạp chí theo cách gọi của OpenAlex
const OPENALEX_ARTICLES = new Set(["article", "review", "letter", "editorial"]);

function yearOf(d: DateParts | undefined): number | undefined {
  return d?.["date-parts"]?.[0]?.[0] ?? undefined;
}

const tidy = (s: string | null | undefined) => cleanText(s) || undefined;

// Bỏ emoji (có thật: "... Be Too Big? 🦜" trong Crossref) và dấu câu thừa ở cuối
const cleanTitle = (s: string) =>
  s
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, "")
    .replace(/\s+/g, " ")
    .replace(/[\s.,;:]+$/, "");

// Có nhà xuất bản gửi cả dòng thư mục vào ô nơi xuất bản, ví dụ
// "Abingdon, Oxon ; New York, NY : Routledge, 2021.": chỉ giữ nơi đầu tiên
const cleanPlace = (s: string | undefined) => tidy(cleanTitle((s ?? "").split(/[;:]/)[0]));

function pageFields(page: string | undefined, article: string | undefined): Pick<Source, "pages" | "article"> {
  const p = page?.replace(/\s*[-‐‑–—]+\s*/g, "-");
  // "e0123456" là số bài của tạp chí online, không phải số trang
  // Số đơn từ 5 chữ số trở lên ("102274") cũng vậy: Elsevier gửi số bài vào ô số trang
  if (p && (/^e\d+$/i.test(p) || /^\d{5,}$/.test(p) || p === article)) return { article: p };
  return p ? { pages: p } : { article };
}

// Crossref hay tách phần phụ đề ra ô riêng: ghép lại thành tên đầy đủ
export function fullTitle(c: CrossrefWork): string {
  const title = cleanTitle(cleanText(c.title?.[0]));
  const subtitle = cleanTitle(cleanText(c.subtitle?.[0]));
  return title && subtitle && !title.toLowerCase().includes(subtitle.toLowerCase()) ? `${title}: ${subtitle}` : title;
}

function readCrossref(doi: string, c: CrossrefWork, t: Translate): Source | null {
  const kind = CROSSREF_KINDS[c.type ?? ""];
  const title = fullTitle(c);
  if (!kind || !title) return null;

  const notes: string[] = [];
  const people = (list: CrossrefPerson[] | undefined) => readPeople(list ?? [], crossrefName, fromCrossref, title, notes, t);
  const online = yearOf(c.published) ?? yearOf(c.issued);
  const print = yearOf(c["published-print"]);
  if (print && online && print !== online) {
    notes.push(t(
        `It appeared online in ${online} and in print in ${print}. This uses the print year, which goes with the volume and issue.`,
        `Bài đăng online năm ${online} và in năm ${print}. Trích dẫn này dùng năm in, vì năm đó đi cùng số tập và số báo.`,
      ));
  }
  return {
    kind,
    ...(c.type === "report" ? { report: true } : {}),
    authors: people(c.author),
    editors: people(c.editor),
    year: print ?? online,
    title,
    language: tidy(c.language),
    container: tidy(c["container-title"]?.[0]) ?? tidy(c.institution?.[0]?.name),
    volume: tidy(c.volume),
    issue: tidy(c.issue),
    ...pageFields(tidy(c.page), tidy(c["article-number"])),
    edition: tidy(c["edition-number"]),
    publisher: tidy(c.publisher),
    place: cleanPlace(c["publisher-location"]),
    degree: tidy(c.degree?.[0]),
    doi,
    notes,
  };
}

// Năm nằm ngay trong mã arXiv (1706.03762 -> 2017, hep-th/9901001 -> 1999). Đáng tin hơn năm của OpenAlex,
// vì OpenAlex gộp preprint với bản đăng sau đó.
export function arxivYear(doi: string): number | undefined {
  const yy = doi.match(/^10\.48550\/arxiv\.(?:.*\/)?(\d{2})\d{2}/i)?.[1];
  if (!yy) return undefined;
  return Number(yy) >= 91 ? 1900 + Number(yy) : 2000 + Number(yy);
}

function readOpenAlex(doi: string, o: OpenAlexWork, t: Translate): Source | null {
  const title = cleanTitle(cleanText(o.display_name));
  if (!title) return null;
  const notes = [t(
      "Surnames and initials were split automatically. Compare them with the paper.",
      "Họ và chữ viết tắt của tên được tách tự động. Bạn so lại với bài gốc nhé.",
    )];
  const base = {
    authors: readPeople(o.authorships ?? [], openAlexName, (a) => splitFullName(a.author?.display_name ?? ""), title, notes, t),
    editors: [],
    title,
    language: tidy(o.language),
    notes,
  };
  if (/^10\.48550\/arxiv\./i.test(doi)) {
    return {
      ...base,
      kind: "preprint",
      year: arxivYear(doi) ?? o.publication_year ?? undefined,
      container: "arXiv",
      doi: doi.replace(/arxiv/i, "arXiv"),
      notes: [...base.notes, t(
        "This cites the arXiv version. If you read the version in a journal or conference, cite that one instead.",
        "Đây là trích dẫn cho bản arXiv. Nếu bạn đọc bản đăng ở tạp chí hay hội nghị thì trích dẫn bản đó.",
      )],
    };
  }
  // Bản ghi OpenAlex của một DOI khác (preprint gộp với bản đã đăng) thì không dùng
  const own = o.doi?.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase() === doi.toLowerCase();
  const container = venueCase(cleanText(o.primary_location?.source?.display_name));
  if (!own || !container || o.primary_location?.source?.type !== "journal" || !OPENALEX_ARTICLES.has(o.type ?? "")) return null;
  const { volume, issue, first_page: first, last_page: last } = o.biblio ?? {};
  return {
    ...base,
    kind: "journal",
    year: o.publication_year ?? undefined,
    container,
    volume: tidy(volume),
    issue: tidy(issue),
    ...pageFields(first ? (last && last !== first ? `${first}-${last}` : first) : undefined, undefined),
    doi,
  };
}

// null = loại tài liệu này chưa viết trích dẫn tự động được (ví dụ dataset)
export function readSource(doi: string, cr: Fetched<CrossrefWork>, oa: Fetched<OpenAlexWork>, t: Translate): Source | null {
  return cr.status === "ok" ? readCrossref(doi, cr.data, t) : oa.status === "ok" ? readOpenAlex(doi, oa.data, t) : null;
}

// ---------- Tên bài, số thứ tự ----------

// Tên bài viết hoa gần hết các từ chính ("Attention Is All You Need")?
export function looksTitleCase(title: string): boolean {
  const words = title
    .replace(/[:?!–—]\s+\S+/g, " ") // từ đầu của phần phụ đề viết hoa là bình thường
    .split(/\s+/)
    .slice(1)
    .filter((w) => /^\p{L}{3,}/u.test(w) && !SMALL_WORDS.has(w.toLowerCase()));
  return words.length >= 2 && words.filter((w) => /^\p{Lu}/u.test(w)).length / words.length >= 0.75;
}

export function ordinal(n: string): string {
  if (!/^\d+$/.test(n)) return n;
  const v = Number(n);
  const suffix = v % 100 >= 11 && v % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][v % 10] ?? "th");
  return `${v}${suffix}`;
}
