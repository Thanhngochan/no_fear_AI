// Bảng so sánh "Chatbot AI / No Fear" dưới 3 tính năng ở trang chủ. Lời do Lucy viết, cả hai ngôn ngữ.
// Quy tắc: giữ chữ "có thể" / "may", không nêu tên hãng nào, và cột No Fear chỉ ghi điều web đang làm được thật.
// Điện thoại: mỗi dòng thành một thẻ xếp dọc (globals.css). role=... giữ cho máy đọc màn hình vẫn hiểu đây là bảng.
import { getT } from "@/lib/i18n-server";

export async function CompareTable() {
  const t = await getT();
  const ai = t("AI chatbots", "Chatbot AI");
  const rows = [
    [
      t("May give you sources that don't exist", "Có thể đưa ra tài liệu tham khảo không có thật"),
      t("Looks up each source in academic databases", "Đối chiếu từng nguồn với các cơ sở dữ liệu học thuật"),
    ],
    [
      t("May not mention a retraction", "Có thể không cảnh báo khi một bài đã bị rút lại"),
      t("Checks the papers it finds against retraction records", "Đối chiếu các bài tìm thấy với dữ liệu về bài bị rút lại"),
    ],
    [
      t("May miss gaps between text and list", "Có thể bỏ sót khi đối chiếu trích dẫn với danh mục"),
      t("Compares the citations in your text with your list", "Đối chiếu trích dẫn trong bài với danh mục tài liệu tham khảo"),
    ],
    [
      t("May fill in missing details", "Có thể tự điền chi tiết còn thiếu"),
      t("Builds APA from database records, leaves gaps blank", "Trình bày APA theo bản ghi trong cơ sở dữ liệu, thiếu chi tiết nào thì để trống"),
    ],
    [
      t("May need your whole essay uploaded", "Có thể cần bạn gửi toàn bộ bài viết lên"),
      t("Your essay stays in your browser", "Bài viết ở lại trong trình duyệt của bạn"),
    ],
  ];
  return (
    <section className="compare" aria-labelledby="compare-h">
      <h2 className="sub" id="compare-h">
        {t("AI helps you write. No Fear helps you check your sources.", "AI giúp bạn viết. No Fear giúp bạn kiểm tra nguồn.")}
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
            <tr role="row" key={noFear} data-anim="">
              <td role="cell" data-label={ai}>{chatbot}</td>
              <td role="cell" data-label="No Fear">{noFear}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="compare-note">
        {t(
          "No Fear can miss things too. Always open the original paper before you cite it.",
          "No Fear cũng có thể bỏ sót. Bạn vẫn nên mở bài gốc trước khi trích dẫn.",
        )}
      </p>
    </section>
  );
}
