// So trích dẫn trong bài với danh sách nguồn. Mọi việc chạy trong trình duyệt (components/CitationMatch.tsx).
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { pageMeta } from "@/lib/seo";
import { translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";
import { CitationMatch } from "@/components/CitationMatch";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("Citation Match: do your citations match your reference list?", "Đối chiếu trích dẫn với danh mục tài liệu tham khảo"),
    description: t(
      "Paste your essay or paper and find citations that are missing from the reference list, and sources you never cite. Your text stays in your browser.",
      "Dán bài viết để tìm trích dẫn không có trong danh mục tài liệu tham khảo và nguồn không được nhắc tới trong bài. Bài viết không rời khỏi trình duyệt của bạn.",
    ),
    path: "/tools/citation-match",
  });
}

export default async function CitationMatchPage() {
  const t = await getT();
  return (
    <div className="band wide pc box-first">
      <Link className="back" href="/tools/reference-check">
        ← {t("Reference Check", "Kiểm tra trích dẫn")}
      </Link>
      <h1 className="ft">{t("Citation Match", "Đối chiếu trích dẫn với danh mục")}</h1>
      <p className="lead">
        {t(
          "Before you hand in an essay or submit a paper: does every citation in the text have a source in the list, and is every source in the list cited?",
          "Trước khi nộp bài luận hay gửi bản thảo: trích dẫn nào trong bài cũng có nguồn trong danh mục tài liệu tham khảo chưa, và nguồn nào trong danh mục cũng được nhắc tới chưa?",
        )}
      </p>
      <p>
        {t("Want your sources checked too? ", "Muốn tra cứu luôn các nguồn? ")}
        <Link href="/tools/reference-check">{t("Reference Check does both in one paste", "Kiểm tra trích dẫn làm cả hai trong một lần dán")} →</Link>
      </p>
      <CitationMatch />
      <details className="box guard pc-limits">
        <summary>{t("What this tool can and cannot see", "Công cụ này đọc được gì")}</summary>
        {t(<GuideEn />, <GuideVi />)}
      </details>
    </div>
  );
}

function GuideEn() {
  return (
    <>
      <ul>
        <li>
          It reads author and year citations (APA, Harvard), numbers in brackets (IEEE, and Vancouver when the list is
          numbered), and author and page (MLA).
        </li>
        <li>
          It cannot read styles that cite only in footnotes, or raised numbers. It can also miss a citation written in
          an unusual way, so treat the result as a second pair of eyes, not a guarantee.
        </li>
        <li>
          A name with a year in brackets is sometimes only a date, such as “Paris Agreement (2015)”. If it is not a
          citation, ignore it.
        </li>
        <li>
          In “Freud, as cited in Smith, 2020”, only Smith is expected in the list. Personal communications are skipped.
        </li>
        <li>It does not know whether a source says what you cite it for. Only reading the source tells you that.</li>
      </ul>
    </>
  );
}

function GuideVi() {
  return (
    <>
      <ul>
        <li>
          Đọc được kiểu tác giả và năm (APA, Harvard), số trong ngoặc (IEEE, và Vancouver khi danh mục có đánh số), và
          kiểu tác giả kèm số trang (MLA).
        </li>
        <li>
          Chưa đọc được kiểu chỉ ghi nguồn ở chú thích cuối trang, hay số nhỏ phía trên. Trích dẫn viết theo cách lạ
          cũng có thể bị sót, nên bạn coi kết quả là một lần kiểm tra thêm, không phải lời bảo đảm.
        </li>
        <li>
          Một cái tên kèm năm trong ngoặc đôi khi chỉ là mốc thời gian, ví dụ “Hiệp định Paris (2015)”. Nếu không phải
          trích dẫn thì bạn bỏ qua.
        </li>
        <li>
          Với “Freud, as cited in Smith, 2020”, chỉ Smith cần có trong danh mục. Trao đổi cá nhân (personal
          communication) được bỏ qua.
        </li>
        <li>Công cụ không biết nguồn có nói đúng điều bạn trích hay không. Chỉ đọc nguồn mới biết được.</li>
      </ul>
    </>
  );
}
