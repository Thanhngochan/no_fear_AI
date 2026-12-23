// Kết luận chung cho cả danh sách: màu, dấu và dòng tiêu đề trên cùng của kết quả Reference Check.
// Nguyên tắc: dấu ✓ xanh chỉ hiện khi MỌI trích dẫn đều tra được và đều ổn.
import type { RefStatus } from "./reference-lookup";

export type ListSummary = {
  level: "red" | "caution" | "clear" | "unknown";
  headline: string;
  note?: string;
};

export function summarizeList(statuses: RefStatus[]): ListSummary {
  const has = (s: RefStatus) => statuses.includes(s);
  const total = statuses.length;
  const checked = statuses.filter((s) => s !== "error").length;

  if (!checked) {
    return {
      level: "unknown",
      headline: total === 1 ? "This reference could not be checked" : "None of these references could be checked",
      note: "The paper databases did not answer in time. This says nothing about whether the sources are real. Try again in a few minutes.",
    };
  }
  const noun = `reference${total === 1 ? "" : "s"}`;
  return {
    level: has("retracted") || has("not_found") ? "red" : has("check") || checked < total ? "caution" : "clear",
    headline: checked < total ? `${checked} of ${total} ${noun} checked` : `${total} ${noun} checked`,
  };
}
