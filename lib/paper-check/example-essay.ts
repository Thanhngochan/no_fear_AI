// Bài mẫu cho nút "Try an example": có một bài bị rút lại, một nguồn bịa, một trích dẫn thiếu nguồn,
// một nguồn chưa được trích, và một nguồn có tóm tắt để so.
import type { Locale } from "../i18n";
import { EXAMPLE_LIST } from "./share-list";

const EN = `Chatbots and student writing

Many chatbots are built on the transformer, a model that relies on attention alone (Vaswani et al., 2017). Late-night chatbot use has been linked to less original essays (Harrington & Okafor, 2022). Students also say that chatbots save them time (Tran, 2021).

A false claim can spread for years. Wakefield et al. (1998) is often used as an example.

References

`;

const VI = `Chatbot và bài viết của sinh viên

Nhiều chatbot được xây trên transformer, một mô hình chỉ dựa vào cơ chế attention (Vaswani và cộng sự, 2017). Có nghiên cứu cho rằng dùng chatbot lúc khuya khiến bài viết kém độc đáo hơn (Harrington & Okafor, 2022). Sinh viên cũng nói rằng chatbot giúp họ tiết kiệm thời gian (Trần, 2021).

Một thông tin sai có thể lan truyền nhiều năm. Wakefield và cộng sự (1998) là ví dụ hay được nhắc tới.

Tài liệu tham khảo

`;

export const exampleEssay = (locale: Locale) => (locale === "vi" ? VI : EN) + EXAMPLE_LIST;
