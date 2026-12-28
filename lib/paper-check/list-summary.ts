// Dòng kết luận trên cùng của trang kết quả: màu, dấu và câu tiêu đề.
// Nguyên tắc: dấu ✓ xanh chỉ hiện khi MỌI nguồn đều tra được và đều ổn.
import { translator, type Locale } from "../i18n";
import type { EssayReport } from "./essay-report";

export type ListSummary = { level: "red" | "caution" | "clear" | "unknown"; headline: string };

/** notSent: số mục chưa được gửi đi kiểm tra (bị giữ lại, hoặc quá số nguồn cho phép). */
export function summarize(r: EssayReport, notSent: number, locale: Locale = "en"): ListSummary {
  const t = translator(locale);
  const n = r.toFix;
  if (n) {
    return {
      level: r.retracted.length || r.notFound.length || r.missing.length ? "red" : "caution",
      headline: t(`${n} ${n === 1 ? "thing" : "things"} to fix`, `${n} chỗ cần sửa`),
    };
  }
  const left = r.unchecked.length;
  if (left) {
    return {
      level: "unknown",
      headline: t(`${left} ${left === 1 ? "source" : "sources"} could not be checked yet`, `Chưa kiểm tra được ${left} nguồn`),
    };
  }
  return {
    level: r.unsupported.length || notSent || !r.found.length ? "unknown" : "clear",
    headline: t("No problems found in what this site can check", "Không thấy lỗi nào trong những gì web kiểm tra được"),
  };
}
