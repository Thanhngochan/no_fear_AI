// Viết trích dẫn kiểu Harvard theo hướng dẫn của UNSW:
// https://www.unsw.edu.au/student/managing-your-studies/academic-skills-support/toolkit/referencing/harvard
// Harvard có nhiều phiên bản; file này theo đúng bản UNSW (năm không có ngoặc, tên bài trong ngoặc đơn,
// "vol." / "no." / "pp.", "DOI:" ở cuối, liệt kê đủ mọi tác giả trong danh mục).
// Loại tài liệu mà hướng dẫn không nhắc tới (bài hội nghị đã in, preprint) thì dựa trên mẫu gần nhất,
// như chính hướng dẫn khuyên trong phần FAQ.
// Hàm thuần, không gọi mạng. Thiếu dữ liệu thì ghi vào `notes`, không tự đoán.
import { translator, type Locale, type Translate } from "../i18n";
import { citationText, mergeParts, type CitePart } from "./cite-parts";
import { looksTitleCase, ordinal, readSource, type Person, type Source } from "./cite-source";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";

export const UNSW_HARVARD_URL =
  "https://www.unsw.edu.au/student/managing-your-studies/academic-skills-support/toolkit/referencing/harvard";

export type HarvardCitation = {
  doi: string;
  parts: CitePart[]; // dòng trong danh mục tài liệu (reference list)
  inText: string; // trích dẫn trong bài, ví dụ "(LeCun, Bengio & Hinton 2015)"
  notes: string[]; // điều người dùng cần tự xem lại
};

function joinNames(names: string[], last: string): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${last} ${names[names.length - 1]}`;
}

// Trong danh mục: "LeCun, Y, Bengio, Y & Hinton, G" (đủ mọi tác giả, không dùng et al.)
const listNames = (people: Person[]) =>
  joinNames(people.map((p) => (p.initials ? `${p.family}, ${p.initials}` : p.family)), "&");

// Người biên tập đứng sau "in": tên viết tắt đứng trước họ, "W Hudson & G Bolton"
const editorNames = (people: Person[]) => joinNames(people.map((p) => `${p.initials} ${p.family}`.trim()), "&");

// ---------- Viết trích dẫn ----------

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

// null = loại tài liệu này chưa viết trích dẫn tự động được (ví dụ dataset)
export function harvardCitation(
  doi: string,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  locale: Locale = "en", // chỉ đổi ngôn ngữ của ghi chú; trích dẫn luôn theo mẫu tiếng Anh của UNSW
): HarvardCitation | null {
  const t = translator(locale);
  const source = readSource(doi, cr, oa, t);
  return source && write(source, t);
}

// ---------- Dùng khi copy ----------

// Danh mục tài liệu: bỏ bài trùng, xếp theo ABC
export function referenceList(list: HarvardCitation[]): HarvardCitation[] {
  const byDoi = new Map(list.map((c) => [c.doi.toLowerCase(), c]));
  const key = (c: HarvardCitation) => citationText(c).replace(/^['\s]+/, "");
  return [...byDoi.values()].sort((a, b) => key(a).localeCompare(key(b), "en", { sensitivity: "base" }));
}

// Các trích dẫn trong bài bị trùng nhau (cùng tác giả, cùng năm): cần thêm a, b, c sau năm
export function sameInText(list: { inText: string }[]): string[] {
  const count = new Map<string, number>();
  for (const c of list) count.set(c.inText, (count.get(c.inText) ?? 0) + 1);
  return [...count].filter(([, n]) => n > 1).map(([t]) => t);
}
