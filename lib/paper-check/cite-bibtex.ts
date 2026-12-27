// Viết file BibTeX (.bib) để nhập vào Zotero.
// Dùng chung cho web (components/ZoteroExport.tsx) và thanh bên Google Docs (qua app/api/reference-check).
// Chỉ dùng dữ liệu Crossref/OpenAlex. Thiếu dữ liệu thì bỏ trường đó, không tự điền.
// Tên trường chọn theo bộ đọc BibTeX của Zotero: https://github.com/zotero/translators/blob/master/BibTeX.js
import { translator } from "../i18n";
import { apaList, thesisType, type ApaCitation, type ApaListResult } from "./cite-apa";
import { readSource, type Person, type Source } from "./cite-source";
import type { RefStatus } from "./reference-lookup";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";
import { venueCase } from "./text";

// Cách viết ký tự đặc biệt mà Zotero đọc lại đúng (đã thử với bộ đọc của Zotero). Chữ có dấu để nguyên vì file là UTF-8.
// Chưa giữ được: tên bài có từ hai dấu $ trở lên, vì Zotero coi phần ở giữa là công thức toán.
const SPECIAL: Record<string, string> = { "\\": "\\\\", "~": "{\\~{}}", "^": "\\^{}" };
const escape = (s: string) => s.replace(/[\\~^#$%&_]/g, (c) => SPECIAL[c] ?? `\\${c}`);

// "LeCun, Yann", "King, Jr., Martin L.". Tổ chức nằm trong ngoặc nhọn để Zotero không tách thành họ và tên
function name(p: Person): string {
  if (!p.given) return `{${escape(p.family)}}`;
  const family = /,|\sand\s/i.test(p.family) ? `{${escape(p.family)}}` : escape(p.family);
  return [family, p.suffix && escape(p.suffix), escape(p.given)].filter(Boolean).join(", ");
}
const names = (people: Person[]) => people.map(name).join(" and ");

function entryType(s: Source): string {
  switch (s.kind) {
    case "journal":
      return "article";
    case "chapter":
      return "incollection";
    case "conference":
      return "inproceedings";
    case "book":
      return s.report ? "techreport" : "book";
    case "thesis":
      // Không rõ loại luận văn thì dùng "thesis", Zotero để trống ô loại
      return { "Doctoral dissertation": "phdthesis", "Master's thesis": "mastersthesis" }[thesisType(s.degree)] ?? "thesis";
    case "preprint":
      return "misc";
  }
}

// Khoá có cả đuôi DOI nên hai nguồn cùng tác giả và năm vẫn khác khoá: "LeCun2015_nature14539"
function entryKey(s: Source): string {
  const ascii = (x: string) => x.normalize("NFD").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9.-]/g, "");
  const who = ascii((s.authors[0] ?? s.editors[0])?.family ?? "").replace(/[.-]/g, "");
  return `${who || "ref"}${s.year ?? ""}_${ascii(s.doi.slice(s.doi.indexOf("/") + 1))}`;
}

function write(s: Source): string {
  const inBook = s.kind === "chapter" || s.kind === "conference";
  const school = s.kind === "thesis" ? (s.container ?? s.publisher) : undefined;
  // Preprint: nơi đăng (arXiv, medRxiv) đứng ở chỗ nhà xuất bản, giống danh mục APA. Bài tạp chí không ghi nhà xuất bản
  const publisher =
    s.kind === "journal" || s.kind === "thesis" ? undefined : (s.kind === "preprint" && s.container) || s.publisher;
  const fields: [string, string | undefined][] = [
    ["title", escape(s.title)],
    ["author", names(s.authors)],
    ["editor", names(s.editors)],
    ["year", s.year ? String(s.year) : undefined],
    [inBook ? "booktitle" : "journal", inBook || s.kind === "journal" ? s.container && escape(venueCase(s.container)) : undefined],
    ["volume", s.volume && escape(s.volume)],
    ["number", s.issue && escape(s.issue)],
    ["pages", s.pages ? escape(s.pages).replace(/-/g, "--") : s.article && escape(s.article)],
    ["edition", s.edition && escape(s.edition)],
    ["school", school && escape(school)],
    [s.report ? "institution" : "publisher", publisher && escape(publisher)],
    ["address", s.kind === "journal" ? undefined : s.place && escape(s.place)],
    // DOI để nguyên. Chỉ tách "--", vì Zotero đổi hai gạch liền nhau thành gạch ngang dài
    ["doi", s.doi.replace(/-(?=-)/g, "-{}")],
  ];
  const lines = fields.filter(([, value]) => value).map(([field, value]) => `  ${field} = {${value}}`);
  return `@${entryType(s)}{${entryKey(s)},\n${lines.join(",\n")}\n}`;
}

// null = cùng những loại tài liệu mà APA/Harvard cũng chưa viết được (ví dụ dataset)
export function bibtexEntry(doi: string, cr: Fetched<CrossrefWork>, oa: Fetched<OpenAlexWork>): string | null {
  const source = readSource(doi, cr, oa, translator("en"));
  return source && write(source);
}

// ---------- File để tải ----------

export type BibtexFile = { text: string; count: number; check: number; leftOut: number };

// Lấy đúng những nguồn của danh mục APA (apaList): bỏ nguồn không tìm thấy, bài bị rút và nguồn chưa rõ là bài nào.
// Đổi quy tắc ở đây thì sửa cả zoteroBox() trong google-docs-addon/Sidebar.html.
export function bibtexFile(results: { status: RefStatus; apa?: ApaCitation; bibtex?: string }[]): BibtexFile {
  const entries = new Map(results.flatMap((r) => (r.apa && r.bibtex ? [[r.apa.doi.toLowerCase(), r.bibtex] as const] : [])));
  const list: ApaListResult = apaList(results.map((r) => (r.bibtex ? r : { ...r, apa: undefined })));
  return {
    text: list.items.map((i) => `${entries.get(i.citation.doi.toLowerCase())}\n`).join("\n"),
    count: list.items.length,
    check: list.items.filter((i) => i.check).length,
    leftOut: Object.values(list.leftOut).reduce((a, b) => a + b, 0),
  };
}
