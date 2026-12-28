// Kiểm tra cả danh sách tài liệu tham khảo: dán danh sách, mỗi trích dẫn được tra như Paper Check.
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { pageMeta } from "@/lib/seo";
import { translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";
import { ReferenceCheckForm } from "@/components/ReferenceCheckForm";
import { APA_EXAMPLES_URL } from "@/lib/paper-check/cite-apa";
import { UNSW_HARVARD_URL } from "@/lib/paper-check/cite-harvard";

// Một danh sách 25 trích dẫn cần vài chục lượt gọi API: cho phép tối đa 60 giây
export const maxDuration = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("Reference Check: are these references real?", "Kiểm tra trích dẫn: tài liệu tham khảo có thật không?"),
    description: t(
      "Paste a reference list and see which references exist, which were retracted, and which may be made up by an AI chatbot. Copy the real ones in APA 7th or Harvard.",
      "Dán danh sách tài liệu tham khảo để xem nguồn nào có thật, nguồn nào đã bị rút lại, nguồn nào có thể do chatbot AI bịa ra. Chép được các nguồn có thật theo kiểu APA 7th hoặc Harvard.",
    ),
    path: "/tools/reference-check",
  });
}

export default async function ReferenceCheckPage({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  // ?example=1: người mới bấm "Xem ví dụ" ở trang chủ thì thấy kết quả ngay, không cần dán gì
  const { example } = await searchParams;
  const t = await getT();
  return (
    <div className="band wide pc box-first">
      <Link className="back" href="/tools/paper-check">
        ← {t("Paper Check", "Kiểm tra bài nghiên cứu")}
      </Link>
      <h1 className="ft">{t("Reference Check", "Kiểm tra trích dẫn")}</h1>
      <p className="lead">
        {t(
          "Got a reference list from an AI chatbot, or checking your own assignment or paper? Paste it below. Each reference is looked up in Crossref and OpenAlex, and books in Open Library too: does it exist, does the DOI match the title, and was it retracted? You can copy the real ones as an APA 7th or Harvard reference list.",
          "Chatbot AI vừa viết cho bạn một danh sách tài liệu tham khảo, hay bạn muốn soát lại bài của mình? Dán vào đây. Từng nguồn sẽ được tra trong Crossref và OpenAlex, riêng sách thì tra thêm Open Library: có tồn tại không, DOI có khớp với tên bài không, và đã bị rút lại chưa. Nguồn nào có thật thì bạn chép được theo kiểu APA 7th hoặc Harvard.",
        )}
      </p>
      <ReferenceCheckForm autoExample={example === "1"} />
      <p className="cm-link">
        {t("Do the citations in your text match this list?", "Trích dẫn trong bài đã khớp với danh sách này chưa?")}{" "}
        <Link href="/tools/citation-match">{t("Compare them with Citation Match", "So trích dẫn với danh sách nguồn")} →</Link>
      </p>
      <section className="box guard pc-limits">{t(<GuideEn />, <GuideVi />)}</section>
    </div>
  );
}

function GuideEn() {
  return (
    <>
        <h2>How to read the results</h2>
        <ul>
          <li>
            <strong>Found</strong>: a paper with this title, year and first author exists. It does not prove the paper
            says what it is cited for. For books, it means Open Library or Crossref lists a book with this title, author
            and year.
          </li>
          <li>
            <strong>Check this</strong>: something differs, for example the year, the first author, or the DOI points
            to a different paper. Compare the details yourself.
          </li>
          <li>
            <strong>Not found</strong>: no matching paper in Crossref or OpenAlex. AI chatbots often invent references
            like this.
          </li>
          <li>
            <strong>We can&apos;t check this type here</strong>: it looks like a book, book chapter, report or web page
            that these databases do not list, and they do not list all of those. This does not mean the source is real. Each one comes with a
            way to check it yourself. If we cannot tell what type a source is, it stays “Not found”.
          </li>
          <li>
            <strong>Retracted</strong>: the paper was withdrawn by its journal. Do not cite it as evidence.
          </li>
        </ul>
        <h2>About the abstracts</h2>
        <p>
          Under each “Found” paper you can read its abstract, so you can see whether the paper is about the point you
          cite it for. We do not judge that for you, and an abstract is only a summary, so read the paper before you
          cite it. Abstracts come from Crossref (sent in by the publisher), arXiv, or OpenAlex when the paper has an
          open licence. Many publishers do not share theirs. Then you get only the link to the paper, and this says
          nothing bad about it.
        </p>
        <h2>About the APA 7th list</h2>
        <p>
          It follows the <a href={APA_EXAMPLES_URL}>examples on the official APA Style site</a> and is built from the
          database record of each paper, not from what you pasted. If a detail is missing from the database, it is left
          out, not guessed. The part most likely to need fixing is capital letters in titles: software cannot always
          tell a name from an ordinary word. “Not found”, “Retracted” and “We can&apos;t check this type here” references are never
          in the list.
        </p>
        <h2>About the Zotero file</h2>
        <p>
          The .bib file (BibTeX) holds the same references as the APA list. In Zotero, choose File, then Import, and
          pick the file. Titles keep the capital letters used in the database, so for APA style change them to sentence
          case in Zotero. Look over each item before you cite it.
        </p>
        <h2>About the Harvard references</h2>
        <p>
          They follow <a href={UNSW_HARVARD_URL}>UNSW&apos;s public Harvard guide</a> and are built from the
          database record of the paper, not from what you pasted. Harvard has several versions, so check which one your
          course uses. Compare each reference with the paper itself, because database records can have gaps or mistakes.
          When you quote, paraphrase or summarise, add the page number to the in-text citation, for example (Karskens
          1997, p. 23).
        </p>
        <p className="meta">
          The references you paste are sent to Crossref and OpenAlex to search for them. For books, the title and author
          are also sent to Open Library. This site does not store them.
        </p>
    </>
  );
}

function GuideVi() {
  return (
    <>
      <h2>Cách đọc kết quả</h2>
      <ul>
        <li>
          <strong>Tìm thấy</strong>: có một bài đúng tên, năm và tác giả đầu này. Điều đó chưa chứng minh bài nói đúng
          điều được trích dẫn. Với sách, nghĩa là Open Library hoặc Crossref có cuốn đúng tên, tác giả và năm này.
        </li>
        <li>
          <strong>Cần xem lại</strong>: có chỗ không khớp, ví dụ năm, tác giả đầu, hoặc DOI trỏ tới một bài khác. Bạn tự
          so lại từng chi tiết.
        </li>
        <li>
          <strong>Không tìm thấy</strong>: không có bài nào khớp trong Crossref hay OpenAlex. Chatbot AI thường bịa ra
          trích dẫn kiểu này.
        </li>
        <li>
          <strong>Loại này không kiểm tra được ở đây</strong>: nguồn có vẻ là sách, chương sách, báo cáo hoặc trang web,
          và hai cơ sở dữ liệu này không có đủ những loại đó. Điều đó không có nghĩa là nguồn có thật. Mỗi nguồn đều có
          kèm cách để bạn tự kiểm tra. Nguồn nào không rõ là loại gì thì vẫn báo “Không tìm thấy”.
        </li>
        <li>
          <strong>Đã bị rút lại</strong>: tạp chí đã rút bài. Đừng trích dẫn làm bằng chứng.
        </li>
      </ul>
      <h2>Về phần tóm tắt</h2>
      <p>
        Dưới mỗi bài “Tìm thấy” có phần tóm tắt (abstract), để bạn xem bài có nói về điều mình trích không. Trang này
        không kết luận thay bạn, và tóm tắt chỉ là bản rút gọn, nên bạn đọc bài gốc trước khi trích dẫn. Tóm tắt lấy từ
        Crossref (do nhà xuất bản gửi lên), arXiv, hoặc OpenAlex khi bài có giấy phép mở. Nhiều nhà xuất bản không chia
        sẻ tóm tắt. Khi đó chỉ có link tới bài gốc, và điều này không có nghĩa là bài có vấn đề.
      </p>
      <h2>Về danh mục kiểu APA 7th</h2>
      <p>
        Danh mục theo <a href={APA_EXAMPLES_URL}>các ví dụ trên trang chính thức của APA Style</a> và được viết từ dữ
        liệu của từng bài trong cơ sở dữ liệu, không phải từ phần bạn dán vào. Cơ sở dữ liệu thiếu chi tiết nào thì chi
        tiết đó được bỏ ra, không tự đoán. Chỗ hay phải sửa nhất là chữ hoa trong tên bài, vì máy không phải lúc nào
        cũng phân biệt được tên riêng với từ thường. Nguồn “Không tìm thấy”, “Đã bị rút lại” và “Loại này không kiểm tra
        được ở đây” không bao giờ có trong danh mục.
      </p>
      <h2>Về file cho Zotero</h2>
      <p>
        File .bib (BibTeX) có đúng những nguồn trong danh mục APA. Trong Zotero, bạn chọn File, rồi Import, và chọn file
        này. Tên bài giữ nguyên chữ hoa như trong cơ sở dữ liệu, nên nếu dùng kiểu APA thì bạn đổi tên bài sang dạng
        “sentence case” trong Zotero. Bạn xem lại từng mục trước khi trích dẫn.
      </p>
      <h2>Về trích dẫn kiểu Harvard</h2>
      <p>
        Trích dẫn theo <a href={UNSW_HARVARD_URL}>hướng dẫn Harvard công khai của UNSW</a> và được viết từ dữ liệu của
        bài trong cơ sở dữ liệu, không phải từ phần bạn dán vào. Harvard có nhiều phiên bản, nên bạn xem môn học của mình
        dùng bản nào. So từng trích dẫn với bài gốc, vì dữ liệu có thể thiếu hoặc sai. Khi trích nguyên văn, diễn đạt lại
        hoặc tóm tắt, bạn thêm số trang vào trích dẫn trong bài, ví dụ (Karskens 1997, p. 23).
      </p>
      <p className="meta">
        Danh sách bạn dán được gửi tới Crossref và OpenAlex để tìm. Với sách, tên sách và tác giả cũng được
        gửi tới Open Library. Trang này không lưu lại danh sách đó.
      </p>
    </>
  );
}
