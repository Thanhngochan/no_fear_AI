// Viết trích dẫn kiểu APA 7th cho danh mục tài liệu tham khảo.
// Dùng chung cho web (components/ApaList.tsx) và thanh bên Google Docs (qua app/api/reference-check).
// Chỉ dùng dữ liệu Crossref/OpenAlex, không dùng chữ người dùng dán vào. Thiếu dữ liệu thì bỏ phần đó, không tự điền.
import { translator, type Locale, type Translate } from "../i18n";
import { mergeParts, type CitePart } from "./cite-parts";
import { ordinal, readSource, type Person, type Source } from "./cite-source";
import type { RefStatus } from "./reference-lookup";
import { sentenceCase } from "./sentence-case";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";
import { venueCase } from "./text";

export const APA_EXAMPLES_URL =
  "https://apastyle.apa.org/style-grammar-guidelines/references/examples/journal-article-references";

export type ApaCitation = {
  doi: string;
  parts: CitePart[];
  sort: string; // khoá xếp ABC: tác giả, năm, tên bài
  inText: string; // chỉ dùng để tìm các nguồn trùng tác giả và năm
  notes: string[];
};

// ---------- Tên người ----------

// "AN" -> "A. N.", "J-P" -> "J.-P."
const dotted = (initials: string) => initials.replace(/\p{L}/gu, "$&. ").replace(/\. -/g, ".-").trim();

const inverted = (p: Person) => [p.family, dotted(p.initials), p.suffix].filter(Boolean).join(", ");

// 2 đến 20 tác giả: dấu phẩy rồi & trước người cuối. Từ 21: 19 người đầu, ". . .", người cuối (không có &)
export function apaAuthors(people: Person[]): string {
  const names = people.map(inverted);
  if (names.length > 20) return `${names.slice(0, 19).join(", ")}, . . . ${names[names.length - 1]}`;
  if (names.length < 2) return names[0] ?? "";
  // Hai tổ chức thì không có dấu phẩy trước &
  if (names.length === 2 && people.every((p) => !p.initials)) return names.join(" & ");
  return `${names.slice(0, -1).join(", ")}, & ${names[names.length - 1]}`;
}

// Người biên tập đứng sau "In": tên viết tắt đứng trước họ, "W. Hudson & G. Bolton"
function apaEditors(people: Person[]): string {
  const names = people.map((p) => `${dotted(p.initials)} ${p.family}`.trim());
  const joined = names.length > 2 ? `${names.slice(0, -1).join(", ")}, & ${names[names.length - 1]}` : names.join(" & ");
  return `${joined} (${names.length > 1 ? "Eds." : "Ed."})`;
}

// ---------- Viết trích dẫn ----------

const stop = (s: string) => (/[.?!…]["'”’]*$/.test(s) ? s : `${s}.`);
const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function thesisType(degree: string | undefined): string {
  if (degree && /ph\.?\s?d|doctor|d\.?phil/i.test(degree)) return "Doctoral dissertation";
  if (degree && /master|^m\.?\s?(?:a|s|sc|phil|ed)\b/i.test(degree)) return "Master's thesis";
  return "Thesis";
}

function write(s: Source, t: Translate): ApaCitation {
  const notes = [...s.notes];
  const year = s.year ? String(s.year) : "n.d.";
  const edited = s.kind === "book" && !s.authors.length && s.editors.length > 0;
  const people = edited ? s.editors : s.authors;
  const { text: titleText, changed } = sentenceCase(s.title);
  const pages = s.pages?.replace(/-/g, "–");
  const publisher = s.publisher && s.publisher !== people[0]?.family ? s.publisher : undefined; // tự xuất bản thì không lặp lại tên
  const standalone = s.kind === "book" || s.kind === "thesis" || s.kind === "preprint"; // tên in nghiêng

  // Ngoặc sau tên sách: "(2nd ed., pp. 3–9)"
  const edition = s.edition && s.edition !== "1" ? `${ordinal(s.edition)} ed.` : undefined;
  const bracket = (...items: (string | undefined)[]) => {
    const inside = items.filter(Boolean).join(", ");
    return inside ? ` (${inside})` : "";
  };

  const after =
    s.kind === "book"
      ? bracket(edition)
      : s.kind === "thesis"
        ? ` [${[thesisType(s.degree), s.container ?? s.publisher].filter(Boolean).join(", ")}]`
        : "";
  const title: CitePart[] = standalone
    ? after
      ? [{ text: titleText, italic: true }, { text: `${after}.` }]
      : [{ text: stop(titleText), italic: true }]
    : [{ text: stop(titleText) }];

  const rest: CitePart[] = [];
  switch (s.kind) {
    case "journal": {
      // Tạp chí, tập(số), trang. Tạp chí và số tập in nghiêng
      const items: CitePart[][] = [];
      if (s.container) items.push([{ text: venueCase(s.container), italic: true }]);
      if (s.volume || s.issue) {
        items.push([
          ...(s.volume ? [{ text: s.volume, italic: true }] : []),
          ...(s.issue ? [{ text: `(${s.issue})` }] : []),
        ]);
      }
      if (pages) items.push([{ text: pages }]);
      else if (s.article) items.push([{ text: `Article ${s.article}` }]);
      items.forEach((item, i) => rest.push(...(i ? [{ text: ", " }] : []), ...item));
      if (items.length) rest.push({ text: "." });
      if (!s.container) notes.push(t("No journal name in the database. Add it.", "Cơ sở dữ liệu thiếu tên tạp chí. Bạn thêm vào nhé."));
      if (!s.volume && !s.issue) notes.push(t(
        "No volume or issue number in the database. Add them if the paper has them.",
        "Cơ sở dữ liệu không có số tập hay số báo. Bài có thì bạn thêm vào.",
      ));
      break;
    }
    case "chapter":
    case "conference": {
      if (s.container) {
        // Tên kỷ yếu là tên riêng của hội nghị nên giữ chữ hoa; tên sách thì viết kiểu sentence case
        const book = s.kind === "chapter" ? sentenceCase(s.container).text : s.container;
        const page = pages && `${/[–,]/.test(pages) ? "pp." : "p."} ${pages}`;
        rest.push(
          { text: s.editors.length ? `In ${apaEditors(s.editors)}, ` : "In " },
          { text: book, italic: true },
          { text: `${bracket(edition, page)}.` },
        );
      } else {
        notes.push(t(
          `No ${s.kind === "chapter" ? "book" : "proceedings"} title in the database. Add it.`,
          `Cơ sở dữ liệu thiếu tên ${s.kind === "chapter" ? "sách" : "kỷ yếu hội nghị"}. Bạn thêm vào nhé.`,
        ));
      }
      if (publisher) rest.push({ text: ` ${stop(publisher)}` });
      if (s.kind === "chapter" && !s.editors.length) notes.push(t(
        "No book editors in the database. Add them after “In” if the book has any.",
        "Cơ sở dữ liệu thiếu tên người biên tập sách. Nếu sách có, bạn thêm vào sau chữ “In”.",
      ));
      break;
    }
    case "book":
      if (publisher) rest.push({ text: stop(publisher) });
      break;
    case "thesis":
      if (thesisType(s.degree) === "Thesis") notes.push(t(
        "The database does not say what kind of thesis this is. Change “Thesis” to “Doctoral dissertation” or “Master's thesis”.",
        "Cơ sở dữ liệu không ghi loại luận văn. Bạn đổi “Thesis” thành “Doctoral dissertation” hoặc “Master's thesis”.",
      ));
      break;
    case "preprint": {
      const server = s.container ?? s.publisher;
      if (server) rest.push({ text: stop(server) });
      break;
    }
  }
  if (["journal", "chapter", "conference"].includes(s.kind) && !pages && !s.article) notes.push(t(
    "No page numbers in the database. Add them if the paper has them.",
    "Cơ sở dữ liệu không có số trang. Bài có thì bạn thêm vào.",
  ));

  if (!people.length) notes.push(t(
    "No author in the database, so the title comes first. Add the author if the source names one.",
    "Cơ sở dữ liệu không có tác giả nên tên bài đứng đầu. Nguồn có ghi tác giả thì bạn thêm vào.",
  ));
  if (!s.year) notes.push(t(
    "No year in the database, so this uses “n.d.” (no date).",
    "Cơ sở dữ liệu không có năm nên trích dẫn ghi “n.d.” (không rõ năm).",
  ));
  if (changed) notes.push(t(
    "Capital letters in this title were changed automatically. Put them back on names of people, places and tests.",
    "Chữ hoa trong tên bài được đổi tự động. Bạn viết hoa lại tên người, địa danh và tên bài kiểm tra nếu có.",
  ));
  if (people.some((p) => p.initials && /^\p{Lu}{4,}$/u.test(p.family))) notes.push(t(
    "Some surnames are in capitals in the database. Change them to normal case.",
    "Một số họ trong cơ sở dữ liệu viết hoa toàn bộ. Bạn đổi lại thành viết thường bình thường.",
  ));

  // Không có tác giả: tên bài đứng đầu, rồi tới năm
  const who = `${apaAuthors(people)}${edited ? ` (${people.length > 1 ? "Eds." : "Ed."})` : ""}`;
  const head: CitePart[] = people.length
    ? [{ text: `${stop(who)} (${year}). ` }, ...title]
    : [...title, { text: ` (${year}).` }];
  const parts: CitePart[] = [
    ...head,
    ...(rest.length ? [{ text: rest[0].text.startsWith(" ") ? "" : " " }, ...rest] : []),
    { text: ` https://doi.org/${s.doi}` },
  ];

  const surnames = people.map((p) => p.family);
  const cited = !people.length ? titleText : surnames.length > 2 ? `${surnames[0]} et al.` : surnames.join(" & ");
  // Khoảng trắng đứng trước số, số đứng trước chữ: "Smith" trước "Smithson", một tác giả trước nhiều tác giả
  const plainTitle = titleText.replace(/^(?:a|an|the)\s+/i, "").toLowerCase();
  const names = people.map((p) => `${letters(p.family)} ${letters(p.initials)}`.trim());
  const sort = [...(names.length ? names : [plainTitle]), s.year ?? "0000", plainTitle].join("  ");
  return { doi: s.doi, parts: mergeParts(parts), sort, inText: `(${cited}, ${year})`, notes };
}

// null = loại tài liệu này chưa viết trích dẫn tự động được (ví dụ dataset)
export function apaCitation(
  doi: string,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  locale: Locale = "en", // chỉ đổi ngôn ngữ của ghi chú
): ApaCitation | null {
  const t = translator(locale);
  const source = readSource(doi, cr, oa, t);
  return source && write(source, t);
}

// ---------- Danh mục để copy ----------

export type ApaItem = { citation: ApaCitation; check: boolean }; // check = nguồn "Check this", nhắc so lại với bài gốc

export type ApaListResult = {
  items: ApaItem[];
  duplicates: number; // nguồn trùng, đã gộp
  leftOut: { notFound: number; retracted: number; unsupported: number; error: number; books: number; unsafe: number }; // books: sách tìm được trong Open Library, phải tự thêm; unsafe: không chắc là bài nào, hoặc loại chưa hỗ trợ
};

// Đổi quy tắc chọn ở đây thì sửa cả apaBox() trong google-docs-addon/Sidebar.html (Google không import được file này).
// Lấy "Found" và "Check this" có trích dẫn an toàn (reference-lookup.ts quyết định), bỏ trùng, xếp A–Z
export function apaList(results: { status: RefStatus; apa?: ApaCitation; book?: boolean }[]): ApaListResult {
  const byDoi = new Map<string, ApaItem>();
  const leftOut = { notFound: 0, retracted: 0, unsupported: 0, error: 0, books: 0, unsafe: 0 };
  let duplicates = 0;
  for (const { status, apa, book } of results) {
    if (status === "not_found") leftOut.notFound++;
    else if (status === "retracted") leftOut.retracted++;
    else if (status === "unsupported") leftOut.unsupported++;
    else if (status === "error") leftOut.error++;
    else if (!apa && book) leftOut.books++;
    else if (!apa) leftOut.unsafe++;
    else {
      const key = apa.doi.toLowerCase();
      const seen = byDoi.get(key);
      if (seen) duplicates++;
      // Cùng một bài mà có dòng "Found" thì không cần nhắc nữa
      byDoi.set(key, { citation: apa, check: status === "check" && (seen?.check ?? true) });
    }
  }
  const items = [...byDoi.values()].sort((a, b) => a.citation.sort.localeCompare(b.citation.sort, "en", { sensitivity: "base" }));
  return { items, duplicates, leftOut };
}
