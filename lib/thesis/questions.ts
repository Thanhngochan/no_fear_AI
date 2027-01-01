// Câu hỏi để tập trả lời hội đồng. Mỗi câu trả lời gồm ba phần: ý chính, bằng chứng trong bài, giới hạn.
// Không dùng AI chấm: trang chỉ nhắc phần nào còn thiếu.
export type Kind = "survey" | "interview" | "company" | "build" | "theory";

export const KINDS: { id: Kind; name: string }[] = [
  { id: "survey", name: "Khảo sát, số liệu" },
  { id: "interview", name: "Phỏng vấn, quan sát" },
  { id: "company", name: "Thực tập tại công ty" },
  { id: "build", name: "Làm sản phẩm, phần mềm" },
  { id: "theory", name: "Phân tích tài liệu, luật" },
];

export type Question = { id: string; ask: string; hint: string };

const START: Question[] = [
  { id: "why", ask: "Vì sao em chọn đề tài này?", hint: "Nêu một vấn đề cụ thể và ai đang gặp nó. “Chưa ai nghiên cứu” một mình thì chưa đủ thuyết phục." },
  { id: "answer", ask: "Em trả lời được câu hỏi nghiên cứu chưa? Câu trả lời là gì?", hint: "Nói câu trả lời trước, trong một câu. Sau đó mới nói cách làm." },
  { id: "new", ask: "Bài của em khác gì các nghiên cứu trước?", hint: "Chọn một nghiên cứu gần nhất trong tổng quan, rồi chỉ đúng một điểm khác." },
];

const BY_KIND: Record<Kind, Question[]> = {
  survey: [
    { id: "sample", ask: "Vì sao em chọn cỡ mẫu này? Mẫu có đại diện không?", hint: "Nêu cách tính hoặc nguồn bạn dựa vào, rồi nói mẫu này không đại diện cho ai." },
    { id: "scale", ask: "Thang đo lấy từ đâu, độ tin cậy ra sao?", hint: "Nêu tác giả gốc, bạn đã sửa gì, và chỉ số ở bảng nào." },
    { id: "number", ask: "Con số trong bảng này nghĩa là gì?", hint: "Chọn bảng quan trọng nhất. Đọc con số thành một câu mà người ngoài ngành cũng hiểu." },
  ],
  interview: [
    { id: "people", ask: "Vì sao em chọn những người này để phỏng vấn?", hint: "Nêu tiêu chí chọn, và ai bị thiếu trong nhóm này." },
    { id: "bias", ask: "Làm sao biết đây không phải ý chủ quan của em?", hint: "Nêu cách mã hoá, kiểm tra lại, hoặc một ý kiến trái chiều bạn đã giữ trong bài." },
    { id: "quote", ask: "Câu trích nào làm em tin vào kết luận này?", hint: "Chọn một câu, nói nó nằm ở trang nào và vì sao nó tiêu biểu." },
  ],
  company: [
    { id: "fit", ask: "Lý thuyết ở chương 1 được dùng vào đâu trong phần thực trạng?", hint: "Chỉ ra một khái niệm ở chương 1 và đúng chỗ nó được dùng ở chương 2." },
    { id: "source", ask: "Số liệu này ở đâu ra, năm nào?", hint: "Nêu tên báo cáo, phòng ban cung cấp, và khoảng thời gian." },
    { id: "feasible", ask: "Giải pháp này công ty có làm được không?", hint: "Gắn giải pháp với đúng một hạn chế đã nêu. Nói ai làm, tốn gì, mất bao lâu." },
  ],
  build: [
    { id: "choice", ask: "Vì sao chọn công nghệ này mà không phải cái khác?", hint: "So với một lựa chọn khác theo một tiêu chí bạn thật sự cần." },
    { id: "test", ask: "Em kiểm thử thế nào, kết quả ra sao?", hint: "Nêu số ca thử, điều kiện thử, và một trường hợp còn sai." },
    { id: "own", ask: "Phần nào do em tự làm, phần nào dùng của người khác?", hint: "Nói thẳng thư viện, mã nguồn hay công cụ AI đã dùng, và phần việc của bạn." },
  ],
  theory: [
    { id: "concept", ask: "Em hiểu khái niệm trung tâm của bài là gì?", hint: "Định nghĩa bằng lời của bạn, rồi nói bạn theo tác giả nào và vì sao." },
    { id: "against", ask: "Có quan điểm nào ngược lại không?", hint: "Nêu quan điểm đó cho công bằng trước, rồi mới nói vì sao bạn không theo." },
    { id: "choose", ask: "Vì sao em chọn những văn bản, tài liệu này?", hint: "Nêu tiêu chí chọn, khoảng thời gian, và loại tài liệu bạn đã cố ý bỏ ra." },
  ],
};

const END: Question[] = [
  { id: "base", ask: "Kết luận và kiến nghị này dựa vào kết quả nào?", hint: "Chọn một kiến nghị, rồi đi ngược về đúng bảng hay mục đã chứng minh nó. Kiến nghị nào không có chỗ dựa thì nên bỏ." },
  { id: "limit", ask: "Hạn chế lớn nhất của bài là gì?", hint: "Chọn một hạn chế thật, nói nó ảnh hưởng tới kết luận nào, và kết luận nào vẫn đứng vững." },
  { id: "more", ask: "Nếu làm lại, em sẽ đổi điều gì?", hint: "Nối tiếp từ hạn chế vừa nêu, để hai câu trả lời khớp nhau." },
];

export const questionsFor = (kind: Kind): Question[] => [...START, ...BY_KIND[kind], ...END];

export type Answer = { point: string; proof: string; limit: string };
export const EMPTY: Answer = { point: "", proof: "", limit: "" };

/** Phần còn thiếu của một câu trả lời; mảng rỗng là đủ ba phần. Chưa viết gì thì trả về null. */
export function missingParts(a: Answer): string[] | null {
  if (!a.point.trim() && !a.proof.trim() && !a.limit.trim()) return null;
  const out: string[] = [];
  if (!a.point.trim()) out.push("Chưa có ý chính. Trả lời thẳng vào câu hỏi trong một câu.");
  else if (a.point.trim().split(/\s+/).length > 50) out.push("Ý chính hơi dài. Rút còn một câu để hội đồng nghe là hiểu ngay.");
  if (!a.proof.trim()) out.push("Chưa có bằng chứng. Nó nằm ở bảng, hình hay trang nào trong bài?");
  else if (!/\d/.test(a.proof)) out.push("Bằng chứng chưa chỉ rõ chỗ. Ghi thêm số trang, số bảng hoặc con số cụ thể.");
  if (!a.limit.trim()) out.push("Chưa nói giới hạn. Nói trước điều bài chưa làm được thì đỡ bị hỏi dồn.");
  return out;
}

export function answersAsText(questions: Question[], answers: Record<string, Answer>): string {
  return questions
    .flatMap((q) => {
      const a = answers[q.id];
      if (!a || !missingParts(a)) return [];
      const rows = [["Ý chính", a.point], ["Bằng chứng", a.proof], ["Giới hạn", a.limit]].filter(([, v]) => v.trim());
      return [[q.ask, ...rows.map(([k, v]) => `${k}: ${v.trim()}`)].join("\n")];
    })
    .join("\n\n");
}
