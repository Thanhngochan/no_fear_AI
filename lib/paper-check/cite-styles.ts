// Danh sách các kiểu trích dẫn: tên trên nút, tên danh mục, câu nhắc riêng. Không có phần viết trích dẫn ở đây,
// nên trình duyệt tải file này rất nhẹ (phần viết chạy trên server: cite-all.ts).
//
// Thêm một kiểu mới (Chicago, IEEE, Vancouver...):
//   1. viết file cite-<kiểu>.ts, hàm nhận Source và trả về Citation (xem cite-mla.ts)
//   2. thêm id vào STYLE_IDS và một mục vào STYLES ở dưới
//   3. thêm hàm đó vào WRITERS trong cite-all.ts
// Thiếu bước nào thì TypeScript báo lỗi. Nút chọn kiểu, danh mục và phần dưới từng nguồn tự có thêm kiểu mới.
import type { Translate } from "../i18n";
import type { PcCopyEvent } from "./outcome";

export const STYLE_IDS = ["apa", "mla", "harvard"] as const;
export type StyleId = (typeof STYLE_IDS)[number];
export const DEFAULT_STYLE: StyleId = "apa";

export type CitationStyle = {
  name: string; // tên trên nút: "Copy as MLA 9"
  guideUrl: string;
  // Tên danh mục hiện trên trang. `copy: true` = tên này cũng nằm ở đầu phần được chép
  heading: (t: Translate, count: number) => { text: string; copy?: true };
  foundOnly?: true; // chỉ lấy nguồn "Found"; không có thì lấy cả "Check this" kèm lời nhắc
  remind?: (t: Translate) => string; // câu nhắc dưới danh mục
  inTextTip?: (t: Translate) => string; // câu nhắc dưới trích dẫn trong bài
  sameInText: (t: Translate, same: string[]) => string; // có nhiều nguồn trùng trích dẫn trong bài
  copyListEvent: PcCopyEvent;
  copyOneEvent?: PcCopyEvent;
};

export const STYLES: Record<StyleId, CitationStyle> = {
  apa: {
    name: "APA 7th",
    guideUrl: "https://apastyle.apa.org/style-grammar-guidelines/references/examples/journal-article-references",
    heading: (t) => ({ text: t("Your APA 7th reference list", "Danh mục tài liệu tham khảo kiểu APA 7th") }),
    remind: (t) => t("Check capital letters and italics before you submit.", "Bạn kiểm tra lại chữ hoa và chữ in nghiêng trước khi nộp bài."),
    sameInText: (t, same) =>
      t(
        `More than one reference would be cited as ${same.join(" and ")}. If the authors are the same, add a, b, c after the year.`,
        `Có nhiều nguồn cùng được trích là ${same.join(" và ")}. Nếu cùng tác giả, bạn thêm a, b, c sau năm.`,
      ),
    copyListEvent: "copy_apa",
  },
  mla: {
    name: "MLA 9",
    guideUrl: "https://style.mla.org/works-cited/works-cited-a-quick-guide/",
    // MLA ghi "Work Cited" khi danh mục chỉ có một nguồn
    heading: (_, count) => ({ text: count === 1 ? "Work Cited" : "Works Cited", copy: true }),
    remind: (t) =>
      t(
        "Check capital letters (especially scientific names) and italics before you submit. MLA lists are double-spaced and start on a new page.",
        "Bạn kiểm tra lại chữ hoa (nhất là tên khoa học) và chữ in nghiêng trước khi nộp bài. Danh mục MLA giãn dòng đôi và bắt đầu ở trang mới.",
      ),
    inTextTip: (t) =>
      t("Add the page you used after the name, for example (Smith 45).", "Bạn thêm số trang đã dùng vào sau tên, ví dụ (Smith 45)."),
    sameInText: (t, same) =>
      t(
        `More than one reference would be cited as ${same.join(" and ")}. If the authors are the same, add a short title, for example (Smith, “Sleep” 45).`,
        `Có nhiều nguồn cùng được trích là ${same.join(" và ")}. Nếu cùng tác giả, bạn thêm tên bài rút gọn, ví dụ (Smith, “Sleep” 45).`,
      ),
    copyListEvent: "copy_mla",
  },
  harvard: {
    name: "Harvard",
    guideUrl: "https://www.unsw.edu.au/student/managing-your-studies/academic-skills-support/toolkit/referencing/harvard",
    heading: (t) => ({ text: t("Your Harvard reference list", "Danh mục tài liệu tham khảo kiểu Harvard") }),
    foundOnly: true,
    sameInText: (t, same) =>
      t(
        `More than one reference has the in-text citation ${same.join(" and ")}. Add a, b, c after the year, both in your text and in the list.`,
        `Có nhiều nguồn trùng trích dẫn trong bài ${same.join(" và ")}. Bạn thêm a, b, c sau năm, cả trong bài viết và trong danh mục.`,
      ),
    copyListEvent: "copy_harvard",
    copyOneEvent: "copy_harvard_one",
  },
};

// ---------- Nhớ kiểu đã chọn ----------

// Chỉ nằm trong trình duyệt của người dùng, không gửi đi đâu
export const STYLE_KEY = "nf-cite-style";

type Store = Pick<Storage, "getItem" | "setItem">;

// `store` là hàm vì chỉ đọc window.localStorage thôi cũng có thể báo lỗi khi trình duyệt chặn lưu
export function readStyle(store: () => Store): StyleId {
  try {
    const saved = store().getItem(STYLE_KEY);
    return STYLE_IDS.find((id) => id === saved) ?? DEFAULT_STYLE;
  } catch {
    return DEFAULT_STYLE;
  }
}

export function saveStyle(store: () => Store, id: StyleId): void {
  try {
    store().setItem(STYLE_KEY, id);
  } catch {
    // không lưu được thì lần này vẫn dùng được, chỉ là lần sau phải chọn lại
  }
}
