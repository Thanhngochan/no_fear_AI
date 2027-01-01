// Chuẩn bị bảo vệ luận văn: soát file Word theo quy định của khoa, rồi tập trả lời hội đồng.
// Làm riêng cho sinh viên Việt Nam nên chỉ có bản tiếng Việt; bản tiếng Anh chỉ có một dòng dẫn sang.
import type { Metadata } from "next";
import SiteLink from "@/components/SiteLink";
import { DefencePractice } from "@/components/DefencePractice";
import { ThesisCheck } from "@/components/ThesisCheck";
import { getLocale } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/seo";

const PATH = "/tools/thesis-check";
const STUDY =
  "https://vnua.edu.vn/tin-tuc-su-kien/nghien-cuu-khoa-hoc/seminar-mot-so-loi-thuong-gap-trong-bao-cao-khoa-luan-cua-sinh-vien-ngon-ngu-anh-k62-va-cach-khac-phuc-51931";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return pageMeta({
    locale,
    available: ["vi"],
    title: locale === "vi" ? "Soát luận văn và tập trả lời hội đồng" : "Thesis check for universities in Vietnam",
    description:
      locale === "vi"
        ? "Soát phông chữ, lề, giãn dòng, bảng hình và trích dẫn trong file Word theo quy định của khoa bạn, rồi tập trả lời các câu hội đồng hay hỏi. File không rời khỏi máy bạn."
        : "A tool in Vietnamese that checks a Word thesis against a department's formatting rules.",
    path: PATH,
  });
}

export default async function ThesisCheckPage() {
  if ((await getLocale()) !== "vi") {
    return (
      <div className="band wide pc">
        <h1 className="ft">Thesis check</h1>
        <p className="lead">This tool follows the thesis rules of universities in Vietnam, so it is only in Vietnamese.</p>
        <p>
          <a href={`/vi${PATH}`} hrefLang="vi">Open it in Vietnamese →</a>
        </p>
        <p>
          Writing in English? <SiteLink href="/tools/reference-check">Reference Check works for any essay or thesis →</SiteLink>
        </p>
      </div>
    );
  }
  return (
    <div className="band wide pc">
      <h1 className="ft">Sắp bảo vệ luận văn?</h1>
      <p className="lead">
        Soát trước phông chữ, lề, bảng hình và trích dẫn, để buổi bảo vệ dành cho điều bạn đã nghiên cứu. Rồi tập trả lời những câu
        hội đồng hay hỏi. Đã bảo vệ xong mà bị yêu cầu chỉnh lại định dạng thì bạn cũng soát ở đây được.
      </p>
      <p className="row start">
        <a className="chip" href="#soat">1. Soát file Word</a>
        <a className="chip" href="#tap">2. Tập trả lời</a>
      </p>
      <h2 id="soat" className="cm-title">1. Soát file Word</h2>
      <ThesisCheck />
      <h2 id="tap" className="cm-title th-part">2. Tập trả lời hội đồng</h2>
      <DefencePractice />
      <details className="box pc-limits">
        <summary>Người chấm hay ghi lỗi gì?</summary>
        <p>
          Học viện Nông nghiệp Việt Nam từng đọc 124 phiếu nhận xét của người hướng dẫn và phản biện, cho 62 khoá luận ngành Ngôn ngữ
          Anh (<a href={STUDY} target="_blank" rel="noopener noreferrer">bài tường thuật, 2021</a>). Sáu nhóm lỗi có ở hơn một nửa số bài:
        </p>
        <ul>
          <li>Lỗi trích dẫn, và danh mục tài liệu tham khảo sai định dạng: phần 1 soát được trích dẫn thiếu, thừa, lệch tên hoặc năm.</li>
          <li>Chính tả, ngữ pháp, và diễn đạt không rõ: phần 1 chỉ tìm được lặp từ, dấu câu, câu quá dài, cách xưng lẫn lộn.</li>
          <li>Tổng quan thiếu, thừa hoặc không hợp, và kết quả sơ sài, chưa trả lời đủ câu hỏi nghiên cứu: bạn tự xem lại bằng phần 2.</li>
        </ul>
        <p>Đây là số liệu của một ngành ở một trường, nên khoa bạn có thể khác.</p>
      </details>
      <details className="box guard pc-limits">
        <summary>Trang này làm được gì và chưa làm được gì</summary>
        <ul>
          <li>Mỗi khoa một quy định. Trang so file với những số bạn nhập, nên bạn lấy số từ văn bản mới nhất của khoa mình.</li>
          <li>Trang không đọc được chữ trong ảnh, trong khung (text box) và ở chú thích cuối trang, cũng chưa soát chính tả từng từ.</li>
          <li>File Word không ghi số trang, nên mỗi lỗi được chỉ bằng đề mục gần nhất và vài chữ đầu để bạn tìm bằng Ctrl+F.</li>
          <li>Trang không biết lập luận của bạn đúng hay sai. Phần tập trả lời chỉ nhắc khi thiếu ý chính, bằng chứng hoặc giới hạn.</li>
          <li>Các câu hỏi do No Fear soạn từ hướng dẫn của các khoa và kinh nghiệm sinh viên kể lại, không phải câu hỏi chắc chắn sẽ gặp.</li>
        </ul>
      </details>
    </div>
  );
}
