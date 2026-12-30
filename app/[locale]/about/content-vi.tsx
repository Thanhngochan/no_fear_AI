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
          dùng AI mà không bị AI lừa. Công cụ chính của trang kiểm tra điều mà cả hai đều cần làm đúng: có tìm thấy
          tài liệu tham khảo trong bài của bạn hay không.
        </p>

        <h2 id="why">Vì sao No Fear AI ra đời</h2>
        <figure className="founder">
          <Image
            src="/images/lucy.webp"
            alt="Hân, sinh viên làm ra No Fear AI"
            width={600}
            height={800}
            sizes="(max-width: 560px) 160px, 200px"
            loading="eager"
            fetchPriority="high"
          />
          <figcaption>Hân, người sáng lập No Fear AI</figcaption>
        </figure>
        <p>
          Mình là Hân, một sinh viên dùng AI để học như nhiều bạn xung quanh. Mình từng thấy một chatbot trả phí giải sai
          bài toán và bài kế toán, nhưng vẫn trình bày bằng giọng tự tin như khi trả lời đúng.
        </p>
        <p>
          Với tài liệu tham khảo, sai sót còn khó nhận ra hơn. Khi được hỏi về nguồn, chatbot có thể đưa ra một danh mục
          trông rất đầy đủ, có tác giả, năm và tên tạp chí, nhưng trong đó có thể có những bài không hề tồn tại. Nếu nộp bài mà
          chưa kiểm tra, bạn có thể mất điểm vì một trích dẫn mà bạn không cố ý làm sai. Còn tự kiểm tra từng nguồn thì mất
          nhiều thời gian, nhất là khi sắp đến hạn nộp.
        </p>
        <p>
          Người làm nghiên cứu cũng gặp vấn đề này, với danh mục dài hơn và bài đăng lên mang tên họ. Ngoài trích dẫn
          không có thật, còn một rủi ro khác: một bài đã đăng có thể bị rút lại sau khi bạn trích dẫn nó.
        </p>
        <p>
          Vì vậy mình làm No Fear AI để giúp bạn trả lời hai câu hỏi: nguồn này có tìm thấy không, và bài này đã bị rút lại
          chưa? Công cụ trả lời bằng lời dễ hiểu và cho bạn thấy câu trả lời lấy từ đâu.
        </p>

        <section className="box guard" aria-labelledby="reference-check">
          <h2 id="reference-check">Kiểm tra cả danh mục trong một lần</h2>
          <p>
            Dán danh mục tài liệu tham khảo mà chatbot viết cho bạn, hoặc danh mục trong bài của chính bạn.{" "}
            <Link href="/tools/reference-check">Công cụ kiểm tra trích dẫn</Link> sẽ tra từng nguồn trong Crossref và
            OpenAlex, hai cơ sở dữ liệu công khai lớn về các nghiên cứu đã đăng. Riêng sách thì tra thêm Open Library, một
            danh mục sách trực tuyến miễn phí. Sau đó công cụ cho bạn biết nguồn nào tìm thấy, bài nào đã bị rút lại,
            và nguồn nào không tìm thấy.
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
          Sợ AI không làm nó biến mất, và cũng không ngăn được một trích dẫn không có thật lọt vào bài của bạn. Điều giúp được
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
            <strong>Người làm nghiên cứu</strong>, từ luận văn đầu tiên tới bài đăng tạp chí, muốn kiểm tra danh mục
            tài liệu tham khảo trước khi nộp để tìm nguồn không tìm thấy, sai thông tin hoặc đã bị rút lại.
          </li>
        </ul>
        <p>
          Những bạn khác cũng luôn được chào đón. Các <Link href="/guides">bài hướng dẫn</Link> được viết bằng lời dễ
          hiểu, cho bất cứ ai dùng AI và muốn kiểm tra lại điều nó nói.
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
