// Chọn nguồn cho danh mục để chép, dùng chung cho mọi kiểu trích dẫn.
import type { Citation } from "./cite-parts";
import { STYLES, type StyleId } from "./cite-styles";
import type { RefStatus } from "./reference-lookup";

export type ListItem = { citation: Citation; check: boolean }; // check = nguồn "Check this", nhắc so lại với bài gốc

export type CitationList = {
  items: ListItem[];
  duplicates: number; // nguồn trùng, đã gộp
  // books: sách tìm được trong Open Library, phải tự thêm; unsafe: không chắc là bài nào, hoặc loại chưa hỗ trợ;
  // pages: trang web có thật, giữ nguyên trích dẫn người dùng đã viết
  // toCheck: nguồn "Check this" mà kiểu này không lấy (foundOnly)
  leftOut: { notFound: number; retracted: number; unsupported: number; error: number; books: number; pages: number; unsafe: number; toCheck: number };
};

export type Listable = { status: RefStatus; citations?: Partial<Record<StyleId, Citation>>; book?: boolean; page?: boolean };

export const countLeftOut = (o: CitationList["leftOut"]) => Object.values(o).reduce((a, b) => a + b, 0);

// Đổi quy tắc chọn ở đây thì sửa cả apaBox() trong google-docs-addon/Sidebar.html (Google không import được file này).
// Lấy "Found" và "Check this" có trích dẫn an toàn (reference-lookup.ts quyết định), bỏ trùng, xếp A–Z
export function citationList(results: Listable[], style: StyleId): CitationList {
  const byDoi = new Map<string, ListItem>();
  const leftOut = { notFound: 0, retracted: 0, unsupported: 0, error: 0, books: 0, pages: 0, unsafe: 0, toCheck: 0 };
  let duplicates = 0;
  for (const { status, citations, book, page } of results) {
    const citation = citations?.[style];
    if (status === "not_found") leftOut.notFound++;
    else if (status === "retracted") leftOut.retracted++;
    else if (status === "unsupported") leftOut.unsupported++;
    else if (status === "error") leftOut.error++;
    else if (!citation && book) leftOut.books++;
    else if (!citation && page) leftOut.pages++;
    else if (!citation) leftOut.unsafe++;
    else if (status === "check" && STYLES[style].foundOnly) leftOut.toCheck++;
    else {
      const key = citation.doi.toLowerCase() || citation.sort; // không có DOI thì so tác giả và tên bài
      const seen = byDoi.get(key);
      if (seen) duplicates++;
      // Cùng một bài mà có dòng "Found" thì không cần nhắc nữa
      byDoi.set(key, { citation, check: status === "check" && (seen?.check ?? true) });
    }
  }
  const items = [...byDoi.values()].sort((a, b) => a.citation.sort.localeCompare(b.citation.sort, "en", { sensitivity: "base" }));
  return { items, duplicates, leftOut };
}

// Các trích dẫn trong bài bị trùng nhau: cần thêm gì đó để phân biệt (mỗi kiểu một cách, xem cite-styles.ts)
export function sameInText(list: { inText: string }[]): string[] {
  const count = new Map<string, number>();
  for (const c of list) count.set(c.inText, (count.get(c.inText) ?? 0) + 1);
  return [...count].filter(([, n]) => n > 1).map(([t]) => t);
}
