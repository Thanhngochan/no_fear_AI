// Tra một loạt trích dẫn (chỉ chạy trên server). Dùng chung cho form trên web (Server Action)
// và cho thanh bên Google Docs (app/api/reference-check).
import type { Locale } from "../i18n";
import type { PcResult } from "./outcome";
import { MAX_REFERENCES, parseReference } from "./references";
import { lookupReference, mapLimit, type RefResult } from "./reference-lookup";

// Kết quả chung cho thống kê: điều đáng lo nhất trong danh sách
function summarize(results: RefResult[]): PcResult {
  if (results.some((r) => r.status === "retracted")) return "red";
  // Sách, báo cáo, trang web không tra được: cũng là "không có bản ghi nào mang tên này", nên tính chung một loại
  if (results.some((r) => r.status === "not_found" || r.status === "unsupported")) return "title_none";
  if (results.some((r) => r.status === "check")) return "title_close";
  if (results.every((r) => r.status === "error")) return "error";
  return "clear";
}

export async function checkReferences(refs: string[], locale: Locale): Promise<{ results: RefResult[]; outcome: PcResult }> {
  const parsed = refs.slice(0, MAX_REFERENCES).map(parseReference);
  // 4 trích dẫn cùng lúc: đủ nhanh mà không dồn quá nhiều yêu cầu vào Crossref/OpenAlex
  const results = await mapLimit(parsed, 4, (ref) => lookupReference(ref, locale));
  return { results, outcome: summarize(results) };
}
