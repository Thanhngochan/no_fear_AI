// Bài mẫu để xem thử kết quả khi chưa có file. Tên người, nguồn và số liệu đều do No Fear đặt ra, và cố ý có lỗi.
import type { Locale } from "../i18n";
import type { Doc, Para } from "./docx";

const FONT = "Times New Roman";

function para(text: string, extra: Partial<Para> = {}, font = FONT): Para {
  return {
    text,
    runs: [{ text, ascii: font, hAnsi: font, size: 13 }],
    heading: null,
    toc: false,
    captionStyle: false,
    inTable: false,
    drawing: false,
    autoNumber: false,
    align: "both",
    line: { times: 1.5 },
    section: 0,
    ...extra,
  };
}
const h1 = (text: string) => para(text, { heading: 1 });
const h2 = (text: string) => para(text, { heading: 2 });
const cell = (text: string) => para(text, { inTable: true });

const VI = [
  h1("CHƯƠNG 1. MỞ ĐẦU"),
  h2("1.1 Lý do chọn đề tài"),
  para("Nhiều sinh viên năm cuối ngủ ít hơn sáu tiếng mỗi đêm trong mùa làm khoá luận, và điều này có thể ảnh hưởng tới điểm số (Trần Văn Mẫu, 2021)."),
  h2("1.3 Câu hỏi nghiên cứu"),
  para("Khoá luận này tìm hiểu xem thời gian ngủ có liên quan tới tới điểm trung bình của sinh viên năm cuối hay không.", {}, "Calibri"),
  h1("CHƯƠNG 2. KẾT QUẢ"),
  para("Bảng 2.1. Thời gian ngủ của người trả lời", { align: "center" }),
  cell("Dưới 6 tiếng"),
  cell("62,5%"),
  para("Trong 80 người trả lời, 62,5% ngủ dưới sáu tiếng mỗi đêm, và nhóm này có điểm trung bình thấp hơn nhóm còn lại (Lê Thị Ví Dụ, 2019)."),
  h1("KẾT LUẬN"),
  para("Khoá luận cho thấy 65,2% người trả lời ngủ dưới sáu tiếng mỗi đêm. Hạn chế của bài là chỉ khảo sát ở một trường, nên chưa thể nói cho mọi sinh viên."),
  h1("TÀI LIỆU THAM KHẢO"),
  para("Trần Văn Mẫu (2021). Giấc ngủ và kết quả học tập của sinh viên. Tạp chí Ví dụ, 3(2), 10-18."),
];

const EN = [
  h1("1. Introduction"),
  para("Many final-year students sleep less than six hours a night while they write their thesis, and this may affect their grades (Example, 2021)."),
  para("This essay argues that sleep matters more than extra study time, and it starts with a important question about how students plan their week.", {}, "Calibri"),
  h1("2. Evidence"),
  h2("2.1 The survey"),
  para("Table 1. Hours of sleep among respondents", { align: "center" }),
  cell("Under 6 hours"),
  cell("62.5%"),
  para("Of the 80 people who answered, 62.5% slept less than six hours, and and they reported lower grades than the others (Sample, 2019)."),
  h2("2.2 What it means"),
  para("Although the sample is small, but the pattern is the same in every year group that answered the questions about sleep."),
  h1("3. Conclusion"),
  para("The survey found that 65.2% of respondents slept less than six hours a night. Further research should ask students at more than one university."),
  h1("References"),
  para("Example, A. (2021). Sleep and student grades. Journal of Examples, 3(2), 10-18."),
];

export function exampleDoc(locale: Locale): Doc {
  return {
    paras: locale === "vi" ? VI : EN,
    sections: [{ width: 21, height: 29.7, top: 2.5, bottom: 2.5, left: 3.5, right: 2 }],
    tracked: 0,
    comments: 0,
    pages: null,
  };
}
