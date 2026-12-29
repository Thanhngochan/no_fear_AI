// Nội dung tiếng Việt của trang "Start here". Sửa ở đây thì sửa cả content-en.tsx.
import type { ReactNode } from "react";
import Link from "@/components/SiteLink";
import { env } from "@/lib/env";

export function StartVi({ sources }: { sources: ReactNode }) {
  return (
    <div className="band">
      <article>
        <p className="meta">Bắt đầu ở đây · 5 phút đọc</p>
        <h1>Bắt đầu với AI mà không phải sợ</h1>
        <p className="lead">
          Bạn không cần biết lập trình hay hiểu toán để dùng AI cho tốt. Bạn cần biết nó giỏi việc gì, hay sai ở đâu, và
          vài thói quen để tự bảo vệ mình. Trang này chỉ nói bấy nhiêu thôi.
        </p>

        <h2>Chatbot thật ra làm gì</h2>
        <p>
          Những công cụ như ChatGPT, Gemini và Claude chạy trên các mô hình ngôn ngữ lớn. Chúng viết câu trả lời bằng cách
          đoán đoạn chữ nào có khả năng xuất hiện tiếp theo, dựa trên những gì học được từ lượng văn bản khổng lồ. Nhờ vậy
          chúng viết nhanh và trôi chảy. Nhưng trôi chảy không có nghĩa là đúng.
        </p>
        <p>
          Viện Tiêu chuẩn và Công nghệ Quốc gia Hoa Kỳ (NIST) coi &quot;confabulation&quot; (tạo ra thông tin không có thật) là một rủi ro
          chính của AI tạo sinh: đưa ra nội dung sai hoặc không có thật bằng giọng rất chắc chắn, thường được gọi là &quot;ảo
          giác&quot; (hallucination) <a href="#sources-h">[1]</a>. Câu sai nghe có thể chắc chắn y như câu đúng.
        </p>

        <h2>Năm thói quen giúp bạn an toàn</h2>
        <ol className="steps">
          <li>
            <strong>Thông tin nào quan trọng thì đối chiếu với bản gốc.</strong> Khi nhóm APA Style nhờ ChatGPT đưa tài
            liệu tham khảo, một trong năm nguồn nó đưa có vẻ không phải bài có thật <a href="#sources-h">[2]</a>. Hỏi công
            cụ xem thông tin lấy từ đâu, rồi tự mở nguồn đó ra đọc.
          </li>
          <li>
            <strong>Đừng dán thứ mà bạn không muốn người lạ thấy.</strong> Trang riêng tư của Google Gemini cho biết một
            số cuộc trò chuyện được người thật đọc lại, và đề nghị người dùng không nhập thông tin bí mật{" "}
            <a href="#sources-h">[3]</a>. Ở chỗ làm, xem quy định về AI của công ty trước khi dán dữ liệu khách hàng hay dữ
            liệu nội bộ.
          </li>
          <li>
            <strong>Theo quy định ở nơi bạn học hay làm, và nói rõ khi đã dùng AI.</strong> Mỗi trường, mỗi tạp chí, mỗi
            công ty có quy định riêng. Nếu cần ghi nguồn phần AI giúp, APA gợi ý mô tả bạn đã dùng công cụ thế nào và kèm
            câu lệnh đã nhập <a href="#sources-h">[2]</a>.
          </li>
          <li>
            <strong>Tin nhắn càng gấp thì càng nên chậm lại.</strong> AI bắt chước được giọng nói. Uỷ ban Thương mại Liên
            bang Hoa Kỳ (FTC) cảnh báo rằng một cuộc gọi hoảng hốt, giọng giống người nhà và xin tiền có thể là giọng giả,
            và khuyên bạn gọi lại cho người đó bằng số mà bạn biết chắc là của họ <a href="#sources-h">[4]</a>.
          </li>
          <li>
            <strong>Dùng AI để bắt đầu, không phải để kết thúc.</strong> Cứ để nó giải thích, lập dàn ý hay viết nháp.
            Kiểm tra, đánh giá và quyết định cuối cùng vẫn là của bạn.
          </li>
        </ol>

        <h2>Khi AI đưa cho bạn một nguồn</h2>
        <ul>
          <li>Mở link ra. Link không tồn tại, hoặc không nói điều AI bảo là nó nói, thì đừng dùng.</li>
          <li>Xem ngày. Lời khuyên về công cụ AI lỗi thời sau vài tháng, không phải vài năm.</li>
          <li>
            Với bài nghiên cứu khoa học, dán DOI hoặc tên bài vào{" "}
            <Link href="/tools/paper-check">Kiểm tra bài nghiên cứu</Link> để xem bài có bị rút lại không, đã bình duyệt
            chưa, và đăng ở tạp chí nào.
          </li>
        </ul>

        <h2>Đọc gì tiếp theo</h2>
        <p>
          Xem các <Link href="/guides">bài hướng dẫn</Link> thực tế về kiểm tra nguồn và dùng AI cho việc học, hoặc đặt câu hỏi{" "}
          {env.forumOpen ? <>trên <Link href="/forum">diễn đàn</Link></> : <>ngay dưới bài</>}. Không có câu hỏi nào là quá cơ bản.
        </p>

        {sources}
      </article>
    </div>
  );
}
