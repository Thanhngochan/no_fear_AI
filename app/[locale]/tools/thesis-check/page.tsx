// Luận văn và bài luận, chia theo tình huống của người đọc: đang viết, sắp nộp, sắp bảo vệ.
// Bản tiếng Việt: viết luận văn bằng tiếng Anh, soát file Word, tập trả lời hội đồng.
// Bản tiếng Anh: viết bài luận và soát file Word (không có phần hội đồng, vì các câu hỏi soạn cho trường ở Việt Nam).
// Các bài đã đăng link tới #soat và #tap, nên giữ hai id này.
import type { Metadata } from "next";
import { DefencePractice } from "@/components/DefencePractice";
import { StepTabs } from "@/components/StepTabs";
import { ThesisCheck } from "@/components/ThesisCheck";
import { localePath } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageMeta } from "@/lib/seo";
import { GuideEn } from "./guide-en";
import { GuideVi } from "./guide-vi";

const PATH = "/tools/thesis-check";
const STUDY =
  "https://vnua.edu.vn/tin-tuc-su-kien/nghien-cuu-khoa-hoc/seminar-mot-so-loi-thuong-gap-trong-bao-cao-khoa-luan-cua-sinh-vien-ngon-ngu-anh-k62-va-cach-khac-phuc-51931";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = locale === "vi" ? "Soát luận văn trước khi ra hội đồng" : "Check your essay before you hand it in";
  return pageMeta({
    locale,
    title,
    image: { url: localePath(locale, `${PATH}/opengraph-image`), alt: title },
    description:
      locale === "vi"
        ? "Hướng dẫn viết luận văn bằng tiếng Anh, soát phông chữ, lề, bảng hình và trích dẫn trong file Word, rồi tập trả lời hội đồng. File không rời khỏi máy bạn."
        : "Write an essay in six steps, then check fonts, margins, tables, wording and citations in your Word file. The file never leaves your device.",
    path: PATH,
  });
}

export default async function ThesisCheckPage() {
  return (await getLocale()) === "vi" ? <Vietnamese /> : <English />;
}

function English() {
  return (
    <div className="band wide pc">
      <h1 className="ft">Write your essay, then check it</h1>
      <p className="lead">For essays, reports and theses. Where are you now?</p>
      <StepTabs
        name="Where are you now?"
        start="write"
        tabs={[
          { id: "write", label: "I'm writing", sub: "Follow six steps", children: <GuideEn /> },
          {
            id: "check",
            label: "I'm about to submit",
            sub: "Check my Word file",
            children: (
              <>
                <h2>Check your Word file</h2>
                <p>Finds formatting that changes halfway, missing citations, wrong table numbers and common wording slips.</p>
                <ThesisCheck />
                <details className="box guard pc-limits">
                  <summary>What this can and can&apos;t do</summary>
                  <ul>
                    <li>It compares your file with the rules you enter, so take the numbers from your own assignment sheet.</li>
                    <li>It cannot read words inside pictures, text boxes or footnotes, and it does not check spelling word by word.</li>
                    <li>Word files do not store page numbers, so each problem is shown with the nearest heading and a few words to find with Ctrl+F.</li>
                    <li>It cannot tell whether your argument is right.</li>
                  </ul>
                </details>
              </>
            ),
          },
        ]}
      />
      <p className="meta">
        <span>
          Defending a thesis in Vietnam? <a href={`/vi${PATH}#tap`} hrefLang="vi">Practise the committee&apos;s questions, in Vietnamese →</a>
        </span>
      </p>
    </div>
  );
}

function Vietnamese() {
  return (
    <div className="band wide pc">
      <h1 className="ft">Viết, soát và bảo vệ luận văn</h1>
      <p className="lead">Bạn đang ở bước nào?</p>
      <StepTabs
        name="Bạn đang ở bước nào?"
        start="soat"
        tabs={[
          { id: "viet", label: "Đang viết", sub: "Cách viết bằng tiếng Anh", children: <GuideVi /> },
          {
            id: "soat",
            label: "Sắp nộp",
            sub: "Soát file Word",
            children: (
              <>
                <h2>Soát file Word</h2>
                <p>Tìm chỗ lệch phông, lề, số bảng, mục lục và trích dẫn. Bài tiếng Việt hay tiếng Anh đều được.</p>
                <ThesisCheck />
                <details className="box pc-limits">
                  <summary>Người chấm hay ghi lỗi gì?</summary>
                  <p>
                    Học viện Nông nghiệp Việt Nam từng đọc 124 phiếu nhận xét của người hướng dẫn và phản biện, cho 62 khoá luận ngành Ngôn ngữ
                    Anh (<a href={STUDY} target="_blank" rel="noopener noreferrer">bài tường thuật, 2021</a>). Sáu nhóm lỗi có ở hơn một nửa số bài:
                  </p>
                  <ul>
                    <li>Lỗi trích dẫn, và danh mục tài liệu tham khảo sai định dạng: phần Soát file soát được trích dẫn thiếu, thừa, lệch tên hoặc năm.</li>
                    <li>Chính tả, ngữ pháp, và diễn đạt không rõ: phần Soát file chỉ tìm được lặp từ, dấu câu, câu quá dài, cách xưng lẫn lộn.</li>
                    <li>Tổng quan thiếu, thừa hoặc không hợp, và kết quả sơ sài, chưa trả lời đủ câu hỏi nghiên cứu: bạn tự xem lại bằng phần Tập trả lời.</li>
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
              </>
            ),
          },
          {
            id: "tap",
            label: "Sắp bảo vệ",
            sub: "Tập trả lời hội đồng",
            children: (
              <>
                <h2>Tập trả lời hội đồng</h2>
                <DefencePractice />
              </>
            ),
          },
        ]}
      />
    </div>
  );
}
