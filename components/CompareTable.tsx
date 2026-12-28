// Bảng so sánh "Chatbot AI / No Fear" dưới 3 tính năng ở trang chủ. Lời do Lucy viết, cả hai ngôn ngữ.
// Quy tắc: giữ chữ "có thể" / "may", không nêu tên hãng nào, và cột No Fear chỉ ghi điều web đang làm được thật.
// Điện thoại: mỗi dòng thành một thẻ xếp dọc (globals.css). role=... giữ cho máy đọc màn hình vẫn hiểu đây là bảng.
import { getT } from "@/lib/i18n-server";

export async function CompareTable() {
  const t = await getT();
  const ai = t("AI chatbots", "Chatbot AI");
  const rows = [
    [
      t("May give you sources that don't exist", "Có thể đưa ra nguồn không tồn tại"),
      t("Looks up each source in academic databases", "Tra từng nguồn trong kho dữ liệu học thuật"),
    ],
    [
      t("May not mention a retraction", "Có thể không nhắc bài đã bị rút lại"),
      t("Checks each paper for a retraction", "Kiểm tra từng bài xem đã bị rút lại chưa"),
    ],
    [
      t("May miss gaps between text and list", "Có thể bỏ sót khi so trích dẫn"),
      t("Compares each citation with your list", "So từng trích dẫn với danh sách nguồn"),
    ],
    [
      t("May fill in missing details", "Có thể tự điền chi tiết còn thiếu"),
      t("Builds APA from real records, leaves gaps blank", "Viết APA từ dữ liệu thật, thiếu thì để trống"),
    ],
    // Dòng thứ 5 chỉ được thêm khi ô dán chung (nhánh one-paste-check) đã chạy, vì tới lúc đó câu này mới luôn đúng:
    // "Usually need your whole essay uploaded" | "Your essay stays in your browser"
    // "Thường phải gửi cả bài lên" | "Bài viết ở lại trong trình duyệt của bạn"
  ];
  return (
    <section className="compare" aria-labelledby="compare-h">
      <h2 className="sub" id="compare-h">
        {t("AI helps you write. No Fear helps you trust your sources.", "AI giúp bạn viết. No Fear giúp bạn chắc nguồn.")}
      </h2>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">{ai}</th>
            <th role="columnheader" scope="col">No Fear</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(([chatbot, noFear]) => (
            <tr role="row" key={noFear}>
              <td role="cell" data-label={ai}>{chatbot}</td>
              <td role="cell" data-label="No Fear">{noFear}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="compare-note">
        {t(
          "No Fear can miss things too. Always open the original paper before you cite it.",
          "No Fear cũng có thể sót. Bạn vẫn nên mở bài gốc trước khi trích dẫn.",
        )}
      </p>
    </section>
  );
}
