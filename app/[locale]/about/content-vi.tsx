// Nội dung tiếng Việt của trang About. Sửa ở đây thì sửa cả content-en.tsx.
import Link from "@/components/SiteLink";
import { env } from "@/lib/env";
import Image from "next/image";
import { formatDate } from "@/lib/format";

export function AboutVi({ updated }: { updated: string }) {
  return (
    <div className="band">
      <article>
        <h1>Về No Fear AI</h1>
        <p className="meta">Cập nhật lần cuối {formatDate(updated, false, "vi")}</p>
        <p className="lead">
          No Fear AI là một dự án nhỏ, độc lập, do một sinh viên làm ra cho sinh viên và người làm nghiên cứu muốn
          dùng AI mà không bị AI lừa. Công cụ chính của trang kiểm tra điều mà cả hai đều phải làm đúng: tài liệu tham
          khảo trong bài của bạn có thật hay không.
        </p>

        <h2 id="why">Vì sao một sinh viên làm trang này</h2>
        <figure className="founder">
          <Image
            src="/images/lucy.webp"
            alt="Hân, sinh viên làm ra No Fear AI"
            width={600}
            height={800}
            sizes="(max-width: 560px) 160px, 200px"
            priority
          />
          <figcaption>Hân, người sáng lập No Fear AI</figcaption>
        </figure>
        <p>
          Mình là Hân, và mình là sinh viên. Mình dùng AI để học như phần lớn mọi người xung quanh, và mình đã từng thấy
          một chatbot trả phí đưa đáp án sai môn toán và kế toán, bằng đúng cái giọng tự tin như lúc nó trả lời đúng.
        </p>
        <p>
          Lỗi làm sinh viên lo nhất thì lại âm thầm hơn. Bạn hỏi chatbot về nguồn, nó đưa ra một danh sách tài liệu tham
          khảo gọn gàng, đủ tác giả, năm và tên tạp chí, nhưng trong đó có bài không hề tồn tại. Nộp danh sách đó đi, bạn
          có thể mất điểm vì một trích dẫn mà bạn chưa bao giờ có ý làm giả. Còn kiểm tra tay từng nguồn thì tốn thời
          gian, thứ mà đêm trước hạn nộp bài thường không có.
        </p>
        <p>
          Người làm nghiên cứu cũng gặp đúng vấn đề đó, mà hậu quả còn lớn hơn. Danh sách dài hơn, bài đăng lên mang tên
          bạn, và trích dẫn bịa không phải là rủi ro duy nhất: một bài bạn trích dẫn cũng có thể bị rút lại sau khi bạn
          đã lưu nó.
        </p>
        <p>
          Phía sinh viên thì mình hiểu rõ, vì mình cũng là sinh viên. Còn câu hỏi phía sau thì giống nhau cho cả hai: nguồn
          này có thật không, và giờ còn tin được không? Nên mình đang làm những công cụ trả lời câu hỏi đó bằng lời dễ
          hiểu, và cho bạn thấy câu trả lời lấy từ đâu.
        </p>

        <section className="box guard" aria-labelledby="reference-check">
          <h2 id="reference-check">Kiểm tra cả danh sách trong một lần</h2>
          <p>
            Dán danh sách tài liệu tham khảo mà chatbot viết cho bạn, hoặc danh sách trong bài của chính bạn.{" "}
            <Link href="/tools/reference-check">Công cụ kiểm tra trích dẫn</Link> sẽ tra từng nguồn trong Crossref và
            OpenAlex, hai cơ sở dữ liệu công khai lớn về các nghiên cứu đã đăng. Riêng sách thì tra thêm Open Library, một
            danh mục sách trực tuyến miễn phí. Sau đó công cụ cho bạn biết nguồn nào có thật, nguồn nào đã bị rút lại,
            nguồn nào không tìm thấy và có thể là bịa.
          </p>
          <p className="meta">
            &quot;Không tìm thấy&quot; là lời cảnh báo, chưa phải bằng chứng. Báo cáo, trang web và một số sách không có
            trong các cơ sở dữ liệu này, nên bạn tự kiểm tra những loại đó nhé.
          </p>
          <div className="ctas">
            <Link className="btn" href="/tools/reference-check">
              Kiểm tra trích dẫn của mình
            </Link>
            <Link className="btn ghost" href="/tools/paper-check">
              Kiểm tra một bài
            </Link>
          </div>
        </section>

        <h2 id="name">Vì sao là &quot;No Fear&quot;</h2>
        <p>
          Sợ AI không làm nó biến mất, và cũng không ngăn được trích dẫn bịa tiếp theo rơi vào bài của bạn. Điều giúp được
          bạn là biết cách kiểm tra. Khi đã thấy một thông tin đến từ đâu, và nguồn đó có thật hay không, thì chẳng còn
          mấy điều phải sợ. Mọi công cụ và bài viết ở đây đều để làm việc đó.
        </p>

        <h2>Trang này dành cho ai</h2>
        <ul>
          <li>
            <strong>Sinh viên</strong> muốn dùng AI để học mà không phạm quy, không học sai, không trích dẫn một nguồn
            không tồn tại.
          </li>
          <li>
            <strong>Người làm nghiên cứu</strong>, từ luận văn đầu tiên tới bài đăng tạp chí, muốn soát danh sách tài
            liệu tham khảo trước khi nộp để tìm bài bị bịa, sai thông tin hoặc đã bị rút lại.
          </li>
        </ul>
        <p>
          Những bạn khác cũng luôn được chào đón. Các <Link href="/guides">bài hướng dẫn</Link> được viết bằng lời dễ
          hiểu, và có bài nói về dùng AI khi đi làm hay cách nhận ra lừa đảo bằng AI.
        </p>

        <h2 id="how-we-verify">Bài viết được kiểm chứng thế nào</h2>
        <ol className="steps">
          <li>
            <strong>Ưu tiên nguồn gốc.</strong> Thông tin được dẫn thẳng tới nghiên cứu, tài liệu chính thức hoặc chính
            sách, không phải bài báo hay bài mạng xã hội kể lại.
          </li>
          <li>
            <strong>Bài nào cũng ghi nguồn.</strong> Nguồn nằm ở cuối bài để bạn tự đọc. Không có ít nhất một nguồn thì
            không đăng được bài.
          </li>
          <li>
            <strong>Bài nào cũng ghi ngày.</strong> Bạn thấy được bài đăng khi nào và cập nhật lần cuối khi nào.
          </li>
          <li>
            <strong>Chỗ chưa chắc thì nói rõ, không giấu.</strong> Nếu bằng chứng còn ít, trái chiều hoặc quá mới, bài
            viết sẽ nói vậy.
          </li>
          <li>
            <strong>Nghiên cứu được kiểm tra trước khi trích dẫn.</strong> Mỗi bài nghiên cứu đều được chạy qua{" "}
            <Link href="/tools/paper-check">Kiểm tra bài nghiên cứu</Link> để xem có bị rút lại không và đã bình duyệt
            chưa.
          </li>
        </ol>

        <h2>AI được dùng thế nào ở đây</h2>
        <p>
          Công cụ AI có thể giúp lập dàn ý, chỉnh câu chữ hoặc dịch. Trước khi đăng, một người thật đối chiếu thông tin
          với các nguồn đã ghi, và tác giả chịu trách nhiệm cho từng chữ.
        </p>

        <h2 id="corrections">Sửa sai</h2>
        <p>
          Bạn thấy chỗ sai, link hỏng hoặc có nguồn tốt hơn? Để lại bình luận dưới bài
          {env.forumOpen ? <>, hoặc mở chủ đề trên <Link href="/forum?topic=sources">diễn đàn</Link></> : null}. Lỗi đã xác nhận sẽ được sửa, và ngày &quot;cập nhật lần
          cuối&quot; của bài cũng đổi theo.
        </p>

        <h2>Trang này không phải là gì</h2>
        <p>
          Trang này không đưa lời khuyên pháp lý, y tế hay tài chính, và không được công ty AI nào tài trợ. Công cụ nào
          được nhắc tới là vì có ích cho phần giải thích, không phải vì có ai trả tiền.
        </p>
      </article>
    </div>
  );
}
