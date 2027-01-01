// Chuẩn bị bảo vệ luận văn: soát file Word theo quy định của khoa, rồi tập trả lời hội đồng.
// Làm riêng cho sinh viên Việt Nam nên chỉ có bản tiếng Việt; bản tiếng Anh chỉ có một dòng dẫn sang.
import type { Metadata } from "next";
import SiteLink from "@/components/SiteLink";
import { DefencePractice } from "@/components/DefencePractice";
import { ThesisCheck } from "@/components/ThesisCheck";
import { getLocale } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/seo";

const PATH = "/tools/thesis-check";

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
        hội đồng hay hỏi.
      </p>
      <p className="row start">
        <a className="chip" href="#soat">1. Soát file Word</a>
        <a className="chip" href="#tap">2. Tập trả lời</a>
      </p>
      <h2 id="soat" className="cm-title">1. Soát file Word</h2>
      <ThesisCheck />
      <h2 id="tap" className="cm-title th-part">2. Tập trả lời hội đồng</h2>
      <DefencePractice />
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
