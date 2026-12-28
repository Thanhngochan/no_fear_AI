// Gộp kết quả tra nguồn (từ máy chủ) với kết quả so trích dẫn (trong trình duyệt) thành một danh sách việc cần làm.
// Hàm thuần, chạy trong trình duyệt: bài viết không gửi đi đâu.
import { matchCitations, type BodyPart, type CitationStyle, type Issue, type Place } from "./citations";
import { isProse } from "./only-references";
import type { RefResult } from "./reference-lookup";
import { sentenceAt } from "./sentences";

// "failed": cả đợt gửi bị lỗi. Không có trong bảng: chưa gửi (bị giữ lại, hoặc quá số nguồn cho phép)
export type Results = ReadonlyMap<number, RefResult | "failed">;

export type SourceRow = {
  index: number;
  raw: string;
  number?: number;
  result?: RefResult;
  // Các câu trong bài có trích nguồn này
  sentences: string[];
  uncited: boolean;
};
// unsure: có nhiều nguồn cùng khớp, trang không đoán thay người dùng
export type IssueRow = { issue: Issue; sentences: string[]; unsure: boolean };

export type EssayReport = {
  // null: chỉ dán danh sách nguồn, nên không so trích dẫn
  style: CitationStyle | null;
  retracted: SourceRow[];
  notFound: SourceRow[];
  check: SourceRow[];
  details: IssueRow[]; // trích dẫn khác danh sách ở năm, tên... hiện chung nhóm "Cần xem lại"
  missing: IssueRow[];
  uncited: SourceRow[];
  unsupported: SourceRow[];
  found: SourceRow[];
  unchecked: number[]; // cơ sở dữ liệu không trả lời, hoặc đợt gửi bị lỗi: thử lại được
  toFix: number;
};

const sentencesOf = (places: Place[]) => [...new Set(places.map((p) => sentenceAt(p.part.text, p.start, p.end)))];

// Dưới ngần này chữ mà không có trích dẫn nào thì chỉ là tên bài hay một dòng thừa, chưa phải bài viết
const MIN_ESSAY = 200;

export function essayReport(references: string[], results: Results, body: BodyPart[]): EssayReport {
  // Đoạn văn lẫn trong danh sách (lời cam đoan cuối bài) không phải là một nguồn
  const listed = references.flatMap((r, i) => (isProse(r) ? [] : [i]));
  const match = matchCitations(body, listed.map((i) => references[i]));
  const essay = match.style !== "none" || body.reduce((n, p) => n + p.text.length, 0) >= MIN_ESSAY;

  const sentences = new Map(match.links.map((l) => [listed[l.entry.index], sentencesOf(l.places)]));
  const uncited = new Set(match.uncited.map((u) => listed[u.entry.index]));
  const rows = match.entries.map((e): SourceRow => {
    const index = listed[e.index];
    const r = results.get(index);
    return {
      index,
      raw: e.raw,
      number: e.number,
      result: r === "failed" ? undefined : r,
      sentences: sentences.get(index) ?? [],
      uncited: uncited.has(index),
    };
  });
  const by = (status: RefResult["status"]) => rows.filter((r) => r.result?.status === status);
  const issue = (i: Issue): IssueRow => ({
    issue: i,
    sentences: sentencesOf(i.places),
    unsure: i.kind === "ambiguous" || (i.kind !== "missing" && i.entries.length > 1),
  });

  const [retracted, notFound, check] = [by("retracted"), by("not_found"), by("check")];
  const details = match.check.map(issue);
  const missing = match.missing.map(issue);
  // Nguồn đã nằm trong nhóm phải sửa ở trên thì không đếm thêm lần nữa
  const above = new Set([...retracted, ...notFound, ...check]);
  const unused = rows.filter((r) => r.uncited && !above.has(r));
  return {
    style: essay ? match.style : null,
    retracted,
    notFound,
    check,
    details,
    missing,
    uncited: unused,
    unsupported: by("unsupported"),
    found: by("found"),
    unchecked: [...results].filter(([, r]) => r === "failed" || r.status === "error").map(([i]) => i),
    toFix: retracted.length + notFound.length + check.length + details.length + missing.length + unused.length,
  };
}
