// Tra một loạt trích dẫn (chỉ chạy trên server). Dùng chung cho form trên web (Server Action)
// và cho thanh bên Google Docs (app/api/reference-check).
import type { Locale } from "../i18n";
import type { PcResult } from "./outcome";
import { MAX_REFERENCES, parseReference, type ParsedReference } from "./references";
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

// Server dừng ở 60 giây (maxDuration) và khi đó mất hết kết quả. Tới giây thứ 50 thì trả về những gì đã có,
// các trích dẫn chưa kịp tra ghi là "Could not check".
export const TIME_LIMIT_MS = 50_000;
// Từ giây thứ 30 thì thôi tìm trong Crossref (chậm), phần còn lại chỉ dựa vào OpenAlex và Open Library
const CROSSREF_LIMIT_MS = 30_000;

export async function lookupBefore(deadline: number, ref: ParsedReference, look: () => Promise<RefResult>): Promise<RefResult> {
  const late: RefResult = { raw: ref.raw, status: "error", notes: [] };
  const left = deadline - Date.now();
  if (left <= 0) return late;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<RefResult>((resolve) => {
    timer = setTimeout(resolve, left, late);
  });
  return Promise.race([look(), timeUp]).finally(() => clearTimeout(timer));
}

export async function checkReferences(refs: string[], locale: Locale, { webPages = false } = {}): Promise<{ results: RefResult[]; outcome: PcResult }> {
  const parsed = refs.slice(0, MAX_REFERENCES).map(parseReference);
  const start = Date.now();
  const deadline = start + TIME_LIMIT_MS;
  // 6 trích dẫn cùng lúc. Số lượt gọi tới từng dịch vụ được giữ trong giới hạn của họ ở sources.ts
  const results = await mapLimit(parsed, 6, (ref) => lookupBefore(deadline, ref, () => lookupReference(ref, locale, start + CROSSREF_LIMIT_MS, webPages)));
  return { results, outcome: summarize(results) };
}
