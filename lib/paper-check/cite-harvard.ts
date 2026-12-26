// Viết trích dẫn kiểu Harvard theo hướng dẫn của UNSW:
// https://www.unsw.edu.au/student/managing-your-studies/academic-skills-support/toolkit/referencing/harvard
// Harvard có nhiều phiên bản; file này theo đúng bản UNSW (năm không có ngoặc, tên bài trong ngoặc đơn,
// "vol." / "no." / "pp.", "DOI:" ở cuối, liệt kê đủ mọi tác giả trong danh mục).
// Loại tài liệu mà hướng dẫn không nhắc tới (bài hội nghị đã in, preprint) thì dựa trên mẫu gần nhất,
// như chính hướng dẫn khuyên trong phần FAQ.
// Hàm thuần, không gọi mạng. Thiếu dữ liệu thì ghi vào `notes`, không tự đoán.
import { translator, type Locale, type Translate } from "../i18n";
import { cleanText, SMALL_WORDS, venueCase } from "./text";
import type { CrossrefPerson, CrossrefWork, DateParts, Fetched, OpenAlexWork } from "./sources";

export const UNSW_HARVARD_URL =
  "https://www.unsw.edu.au/student/managing-your-studies/academic-skills-support/toolkit/referencing/harvard";

// Một đoạn chữ của trích dẫn; italic = in nghiêng
export type CitePart = { text: string; italic?: boolean };

export type HarvardCitation = {
  doi: string;
  parts: CitePart[]; // dòng trong danh mục tài liệu (reference list)
  inText: string; // trích dẫn trong bài, ví dụ "(LeCun, Bengio & Hinton 2015)"
  notes: string[]; // điều người dùng cần tự xem lại
};

type Person = { family: string; initials: string }; // tổ chức: chỉ có family

type Kind = "journal" | "chapter" | "conference" | "book" | "thesis" | "preprint";

type Source = {
  kind: Kind;
  authors: Person[];
  editors: Person[];
  year?: number;
  title: string;
  container?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  article?: string; // số bài, dùng khi tạp chí online không đánh số trang
  edition?: string;
  publisher?: string;
  place?: string;
  degree?: string;
  doi: string;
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
  if (family) return { family, initials: initialsOf(cleanText(p.given)) };
  const name = cleanText(p.name);
  return name ? { family: name, initials: "" } : null;
}

const PARTICLES = new Set(["van", "von", "der", "den", "de", "da", "di", "du", "del", "della", "la", "le", "ten", "ter", "bin", "al"]);

// OpenAlex chỉ có tên đầy đủ: lấy từ cuối làm họ, kèm các từ nối đứng trước ("van der Berg")
export function splitFullName(name: string): Person | null {
  const words = cleanText(name).split(" ").filter(Boolean);
  if (!words.length) return null;
  let at = words.length - 1;
  while (at > 1 && PARTICLES.has(words[at - 1])) at--;
  return { family: words.slice(at).join(" "), initials: initialsOf(words.slice(0, at).join(" ")) };
}

const present = <T>(x: T | null | undefined): x is T => x !== null && x !== undefined;

function joinNames(names: string[], last: string): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${last} ${names[names.length - 1]}`;
}

// Trong danh mục: "LeCun, Y, Bengio, Y & Hinton, G" (đủ mọi tác giả, không dùng et al.)
const listNames = (people: Person[]) =>
  joinNames(people.map((p) => (p.initials ? `${p.family}, ${p.initials}` : p.family)), "&");

// Người biên tập đứng sau "in": tên viết tắt đứng trước họ, "W Hudson & G Bolton"
const editorNames = (people: Person[]) => joinNames(people.map((p) => `${p.initials} ${p.family}`.trim()), "&");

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
    authors: (c.author ?? []).map(fromCrossref).filter(present),
    editors: (c.editor ?? []).map(fromCrossref).filter(present),
    year: print ?? online,
    title,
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
  const base = {
    authors: (o.authorships ?? []).map((a) => splitFullName(a.author?.display_name ?? "")).filter(present),
    editors: [],
    title,
    notes: [t(
        "Surnames and initials were split automatically. Compare them with the paper.",
        "Họ và chữ viết tắt của tên được tách tự động. Bạn so lại với bài gốc nhé.",
      )],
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

// ---------- Viết trích dẫn ----------

// Tên bài viết hoa gần hết các từ chính ("Attention Is All You Need")?
export function looksTitleCase(title: string): boolean {
  const words = title
    .replace(/[:?!–—]\s+\S+/g, " ") // từ đầu của phần phụ đề viết hoa là bình thường
    .split(/\s+/)
    .slice(1)
    .filter((w) => /^\p{L}{3,}/u.test(w) && !SMALL_WORDS.has(w.toLowerCase()));
  return words.length >= 2 && words.filter((w) => /^\p{Lu}/u.test(w)).length / words.length >= 0.75;
}

function ordinal(n: string): string {
  if (!/^\d+$/.test(n)) return n;
  const v = Number(n);
  const suffix = v % 100 >= 11 && v % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][v % 10] ?? "th");
  return `${v}${suffix}`;
}

function write(s: Source, t: Translate): HarvardCitation {
  const notes = [...s.notes];
  const year = s.year ? String(s.year) : "n.d.";
  const edited = s.kind === "book" && !s.authors.length && s.editors.length > 0;
  const people = edited ? s.editors : s.authors;
  const italicTitle = s.kind === "book";
  const title: CitePart = italicTitle ? { text: s.title, italic: true } : { text: `'${s.title}'` };

  // Các phần sau năm, nối nhau bằng dấu phẩy
  const rest: CitePart[][] = [];
  const add = (text: string | undefined, italic = false) => {
    if (text) rest.push([{ text, italic }]);
  };
  const pages = s.pages ? `${/[-,]/.test(s.pages) ? "pp." : "p."} ${s.pages}` : s.article ? `article ${s.article}` : undefined;

  switch (s.kind) {
    case "journal":
      add(s.container, true);
      add(s.volume && `vol. ${s.volume}`);
      add(s.issue && `no. ${s.issue}`);
      add(pages);
      if (!s.container) notes.push(t(
        "The journal name is missing from the database. Add it.",
        "Cơ sở dữ liệu thiếu tên tạp chí. Bạn thêm vào nhé.",
      ));
      if (!s.volume && !s.issue) notes.push(t(
        "No volume or issue number in the database. Add them if the paper has them.",
        "Cơ sở dữ liệu không có số tập hay số báo. Bài có thì bạn thêm vào.",
      ));
      if (!pages) notes.push(t(
        "No page numbers in the database. Add them if the paper has them.",
        "Cơ sở dữ liệu không có số trang. Bài có thì bạn thêm vào.",
      ));
      break;
    case "chapter":
    case "conference": {
      const eds = s.editors.length ? `${editorNames(s.editors)} (${s.editors.length > 1 ? "eds" : "ed."}), ` : "";
      if (s.container) rest.push([{ text: `in ${eds}` }, { text: s.container, italic: true }]);
      add(s.publisher);
      add(s.place);
      add(pages);
      if (!s.container) notes.push(t(
        `The ${s.kind === "chapter" ? "book" : "proceedings"} title is missing from the database. Add it.`,
        `Cơ sở dữ liệu thiếu tên ${s.kind === "chapter" ? "sách" : "kỷ yếu hội nghị"}. Bạn thêm vào nhé.`,
      ));
      if (!s.editors.length && s.kind === "chapter") notes.push(t(
        "The book's editors are missing from the database. Add them after “in” if it has any.",
        "Cơ sở dữ liệu thiếu tên người biên tập sách. Nếu sách có, bạn thêm vào sau chữ “in”.",
      ));
      if (!pages) notes.push(t(
        "No page numbers in the database. Add them if the source has them.",
        "Cơ sở dữ liệu không có số trang. Nguồn có thì bạn thêm vào.",
      ));
      if (s.kind === "conference") notes.push(t(
        "The UNSW guide has no example for published conference papers, so this follows its book chapter format.",
        "Hướng dẫn của UNSW không có mẫu cho bài hội nghị đã đăng, nên trích dẫn này theo mẫu chương sách.",
      ));
      break;
    }
    case "book":
      add(s.edition && s.edition !== "1" ? `${ordinal(s.edition)} edn` : undefined);
      add(s.publisher);
      add(s.place);
      if (!s.place) notes.push(t(
        "The place of publication is missing from the database. The guide asks for it after the publisher.",
        "Cơ sở dữ liệu thiếu nơi xuất bản. Hướng dẫn yêu cầu ghi sau tên nhà xuất bản.",
      ));
      break;
    case "thesis":
      add(s.degree ? `${s.degree} thesis` : "thesis");
      add(s.container ?? s.publisher);
      if (!s.degree) notes.push(t(
        "The type of thesis is missing from the database. Change “thesis” to, for example, “PhD thesis”.",
        "Cơ sở dữ liệu không ghi loại luận văn. Bạn đổi “thesis” thành loại đúng, ví dụ “PhD thesis”.",
      ));
      break;
    case "preprint":
      add(s.container ?? s.publisher, true);
      add("preprint");
      notes.push(t(
        "The UNSW guide has no example for preprints, so this adapts its online journal article format.",
        "Hướng dẫn của UNSW không có mẫu cho preprint, nên trích dẫn này dựa theo mẫu bài tạp chí online.",
      ));
      break;
  }
  add(`DOI:${s.doi}`);

  if (!people.length) notes.push(t(
        "No author in the database, so the title comes first. Add the author if the source names one.",
        "Cơ sở dữ liệu không có tác giả nên tên bài đứng đầu. Nguồn có ghi tác giả thì bạn thêm vào.",
      ));
  if (!s.year) notes.push(t(
        "No year in the database, so this uses “n.d.” (no date).",
        "Cơ sở dữ liệu không có năm nên trích dẫn ghi “n.d.” (không rõ năm).",
      ));
  if (looksTitleCase(s.title)) {
    notes.push(t(
        "The guide asks for minimal capitals in this title. Change it to sentence case, but keep names and acronyms.",
        "Hướng dẫn yêu cầu viết hoa ít nhất có thể trong tên bài. Bạn chỉ viết hoa chữ đầu câu, giữ nguyên tên riêng và chữ viết tắt.",
      ));
  }
  if (people.some((p) => p.initials && /^\p{Lu}{4,}$/u.test(p.family))) {
    notes.push(t(
        "Some surnames are in capitals in the database. Change them to normal case.",
        "Một số họ trong cơ sở dữ liệu viết hoa toàn bộ. Bạn đổi lại thành viết thường bình thường.",
      ));
  }

  // Không có tác giả: tên bài đứng đầu, rồi tới năm
  const head: CitePart[] = people.length
    ? [{ text: `${listNames(people)}${edited ? ` (${people.length > 1 ? "eds" : "ed."})` : ""} ${year}, ` }, title]
    : [title, { text: ` ${year}` }];
  const parts = [...head, ...rest.flatMap((r) => [{ text: ", " }, ...r]), { text: "." }];

  const surnames = people.map((p) => p.family);
  const who = !people.length ? s.title : surnames.length > 3 ? `${surnames[0]} et al.` : joinNames(surnames, "&");
  return { doi: s.doi, parts: mergeParts(parts), inText: `(${who} ${year})`, notes };
}

// Gộp các đoạn liền nhau cùng kiểu chữ cho gọn
function mergeParts(parts: CitePart[]): CitePart[] {
  const out: CitePart[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (prev && Boolean(prev.italic) === Boolean(p.italic)) prev.text += p.text;
    else out.push(p.italic ? { text: p.text, italic: true } : { text: p.text });
  }
  return out;
}

// null = loại tài liệu này chưa viết trích dẫn tự động được (ví dụ dataset)
export function harvardCitation(
  doi: string,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  locale: Locale = "en", // chỉ đổi ngôn ngữ của ghi chú; trích dẫn luôn theo mẫu tiếng Anh của UNSW
): HarvardCitation | null {
  const t = translator(locale);
  const source =
    cr.status === "ok" ? readCrossref(doi, cr.data, t) : oa.status === "ok" ? readOpenAlex(doi, oa.data, t) : null;
  return source && write(source, t);
}

// ---------- Dùng khi copy ----------

export function citationText(c: HarvardCitation): string {
  return c.parts.map((p) => p.text).join("");
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// HTML để dán vào Word / Google Docs vẫn giữ chữ nghiêng và thụt dòng treo (hanging indent)
export function citationsHtml(list: HarvardCitation[]): string {
  return list
    .map((c) => {
      const body = c.parts.map((p) => (p.italic ? `<i>${escapeHtml(p.text)}</i>` : escapeHtml(p.text))).join("");
      return `<p style="margin-left:36pt;text-indent:-36pt">${body}</p>`;
    })
    .join("");
}

// Danh mục tài liệu: bỏ bài trùng, xếp theo ABC
export function referenceList(list: HarvardCitation[]): HarvardCitation[] {
  const byDoi = new Map(list.map((c) => [c.doi.toLowerCase(), c]));
  const key = (c: HarvardCitation) => citationText(c).replace(/^['\s]+/, "");
  return [...byDoi.values()].sort((a, b) => key(a).localeCompare(key(b), "en", { sensitivity: "base" }));
}

// Các trích dẫn trong bài bị trùng nhau (cùng tác giả, cùng năm): cần thêm a, b, c sau năm
export function sameInText(list: HarvardCitation[]): string[] {
  const count = new Map<string, number>();
  for (const c of list) count.set(c.inText, (count.get(c.inText) ?? 0) + 1);
  return [...count].filter(([, n]) => n > 1).map(([t]) => t);
}
