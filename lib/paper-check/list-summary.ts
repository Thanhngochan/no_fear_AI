// Kết luận chung cho cả danh sách: màu, dấu và dòng tiêu đề trên cùng của kết quả Reference Check.
// Nguyên tắc: dấu ✓ xanh chỉ hiện khi MỌI trích dẫn đều tra được và đều ổn.
import { translator, type Locale } from "../i18n";
import type { RefStatus } from "./reference-lookup";

export type ListSummary = {
  level: "red" | "caution" | "clear" | "unknown";
  headline: string;
  note?: string;
};

export function summarizeList(statuses: RefStatus[], locale: Locale = "en"): ListSummary {
  const t = translator(locale);
  const has = (s: RefStatus) => statuses.includes(s);
  const total = statuses.length;
  const checked = statuses.filter((s) => s !== "error" && s !== "unsupported").length;

  if (!checked) {
    return {
      level: "unknown",
      headline:
        total === 1
          ? t("This reference could not be checked", "Chưa kiểm tra được trích dẫn này")
          : t("None of these references could be checked", "Chưa kiểm tra được trích dẫn nào"),
      note: has("unsupported") ? undefined : t(
        "The paper databases did not answer in time. This says nothing about whether the sources are real. Try again in a few minutes.",
        "Các cơ sở dữ liệu bài nghiên cứu không trả lời kịp. Điều này không nói lên nguồn có thật hay không. Bạn thử lại sau vài phút nhé.",
      ),
    };
  }
  const noun = `reference${total === 1 ? "" : "s"}`;
  return {
    level: has("retracted") || has("not_found") ? "red" : has("check") || checked < total ? "caution" : "clear",
    headline:
      checked < total
        ? t(`${checked} of ${total} ${noun} checked`, `Đã kiểm tra ${checked} trên ${total} trích dẫn`)
        : t(`${total} ${noun} checked`, `Đã kiểm tra ${total} trích dẫn`),
  };
}
