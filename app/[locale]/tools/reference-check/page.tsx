// Ô dán chung: dán cả bài hoặc danh sách nguồn. Nguồn được tra như Paper Check, trích dẫn trong bài được so ngay trong trình duyệt.
import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { pageMeta } from "@/lib/seo";
import { translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";
import { ReferenceCheckForm } from "@/components/ReferenceCheckForm";
import { HowItWorks } from "@/components/HowItWorks";
import { ScrollMotion } from "@/components/ScrollMotion";
import { STYLES } from "@/lib/paper-check/cite-styles";

// Một danh sách 25 trích dẫn cần vài chục lượt gọi API: cho phép tối đa 60 giây
export const maxDuration = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("Reference Check: can your sources be found?", "Kiểm tra trích dẫn: có tìm thấy tài liệu tham khảo của bạn không?"),
    description: t(
      "Paste your essay or a reference list. See which sources were found, which were retracted, which can't be found, and which citations have no source. Your essay stays in your browser.",
      "Dán bài viết hoặc danh mục tài liệu tham khảo. Xem nguồn nào tìm thấy, bài nào đã bị rút lại, nguồn nào không tìm thấy, và trích dẫn nào còn thiếu nguồn. Bài viết ở lại trong trình duyệt của bạn.",
    ),
    path: "/tools/reference-check",
  });
}

export default async function ReferenceCheckPage({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  const [t, { example }] = await Promise.all([getT(), searchParams]);
  return (
    <div className="band wide pc box-first">
      <Link className="back" href="/">
        ← {t("Home", "Trang chủ")}
      </Link>
      <h1 className="ft">{t("Reference Check", "Kiểm tra trích dẫn")}</h1>
      <p className="lead lead-short">
        {t(
          "ChatGPT can give you sources that don't exist. Paste your essay or just the list to see which ones need another look. Free, no sign-in.",
          "ChatGPT có thể đưa nguồn không tồn tại. Dán bài viết hoặc danh mục vào để xem nguồn nào cần kiểm tra lại. Miễn phí, không cần đăng nhập.",
        )}
      </p>
      {/* ?example=1: điền sẵn bài mẫu và chạy luôn */}
      <ReferenceCheckForm autoExample={example === "1"} />
      <p className="meta rc-where">
        <Link href="/my-lists">{t("Open a list you saved before", "Mở danh mục đã lưu trước đây")} →</Link>
      </p>
      <ScrollMotion />
      <HowItWorks />
      <p className="meta rc-where">
        {t(
          "Where we look: Crossref and OpenAlex, plus Open Library for books. For web pages, this site opens the link to compare the title.",
          "Nơi tra cứu: Crossref và OpenAlex, riêng sách thì tra thêm Open Library. Với trang web, web này mở link để so tên trang.",
        )}
      </p>
      <details className="box guard pc-limits">
        <summary>{t("How to read the results, and what this tool cannot see", "Cách đọc kết quả, và những gì công cụ chưa thấy được")}</summary>
        {t(<GuideEn />, <GuideVi />)}
      </details>
    </div>
  );
}

function GuideEn() {
  return (
    <>
        <h2>How to read the results</h2>
        <ul>
          <li>
            <strong>Found</strong>: a paper with this title, year and first author exists. It only means the source is
            real. It does not mean it is a good source, or that it says what you cite it for. For books, it means Open Library or Crossref lists a book with this title, author
            and year. For web pages, it means the link opens a page with the same title.
          </li>
          <li>
            <strong>Check this</strong>: something differs, for example the year, the first author, or the DOI
            (Digital Object Identifier, a paper&apos;s permanent ID, like <code>10.1038/nature14539</code>) points to a
            different paper. Each one shows what you pasted next to what we found, with the part that differs marked.
          </li>
          <li>
            <strong>Not found</strong>: no match in the places we look (Crossref, OpenAlex, and Open Library for books). This does not prove that the source is
            made up: it may be a book, a report or a Vietnamese-language source that these databases do not list. AI chatbots sometimes invent references like this,
            so search the title on Google Scholar before you decide.
          </li>
          <li>
            <strong>We can&apos;t check this type here</strong>: it looks like a book, book chapter, report or web page
            that these databases do not list, and they do not list all of those. This does not mean the source is real. Each one comes with a
            way to check it yourself. If we cannot tell what type a source is, it stays “Not found”.
          </li>
          <li>
            <strong>Retracted</strong>: the paper was withdrawn by its journal. Do not cite it as evidence. Open the
            retraction notice to see why. We look for this in Crossref (which includes Retraction Watch data) and
            OpenAlex. They can lag by weeks and do not cover every paper, so no warning here does not prove that a paper
            was never retracted.
          </li>
        </ul>
        <h2>About the citations in your text</h2>
        <p>
          If you paste your whole essay, your browser finds where the reference list starts and compares it with the
          citations in your text. It reads author and year (APA, Harvard), numbers in brackets (IEEE, and Vancouver when
          the list is numbered) and author and page (MLA). It cannot read footnotes or raised numbers, and it can miss a
          citation written in an unusual way. “Paris Agreement (2015)” may only be a date: if it is not a citation,
          ignore it.
        </p>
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
          It follows the <a href={STYLES.apa.guideUrl}>examples on the official APA Style site</a> and is built from the
          database record of each paper, not from what you pasted. If a detail is missing from the database, it is left
          out, not guessed. The part most likely to need fixing is capital letters in titles: software cannot always
          tell a name from an ordinary word. “Not found”, “Retracted” and “We can&apos;t check this type here” references are never
          in the list.
        </p>
        <h2>About the MLA 9 list</h2>
        <p>
          It follows the <a href={STYLES.mla.guideUrl}>MLA Style Center</a> and is built from the same database records.
          The list is titled “Works Cited” (“Work Cited” if it has one source). Three or more authors become the first
          author and “et al.” If a detail such as the page numbers is missing, it is left out and named under the
          reference, so you can add it from the source. MLA puts capitals on the main words of an English title. Software
          cannot always tell how a small word is used, so check them. Some journals print the month or season too: MLA
          asks for it, but the database does not say what is printed on the issue, so only the year is given.
        </p>
        <h2>About the Zotero file</h2>
        <p>
          The .bib file (BibTeX) holds the same references as the APA and MLA lists. In Zotero, choose File, then Import, and
          pick the file. Titles keep the capital letters used in the database, so for APA style change them to sentence
          case in Zotero. Look over each item before you cite it.
        </p>
        <h2>About the Harvard references</h2>
        <p>
          They follow <a href={STYLES.harvard.guideUrl}>UNSW&apos;s public Harvard guide</a> and are built from the
          database record of the paper, not from what you pasted. Harvard has several versions, so check which one your
          course uses. Compare each reference with the paper itself, because database records can have gaps or mistakes.
          When you quote, paraphrase or summarise, add the page number to the in-text citation, for example (Karskens
          1997, p. 23).
        </p>
        <p className="meta">
          Only your reference list is sent: to this site, which looks each source up in Crossref and OpenAlex. For books,
          the title and author are also sent to Open Library. For web pages, this site also opens the link to compare the title. This site stores the list only if you press “Save this list”. Your essay is not sent
          anywhere.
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
          <strong>Tìm thấy</strong>: có một bài đúng tên, năm và tác giả đầu này. Điều đó chỉ có nghĩa là
          nguồn có thật, không có nghĩa là nguồn tốt hay bạn đã trích đúng ý. Với sách, nghĩa là Open Library hoặc Crossref có cuốn đúng tên, tác giả và năm này. Với trang web, nghĩa là link mở ra trang có cùng tên.
        </li>
        <li>
          <strong>Cần xem lại</strong>: có chỗ không khớp, ví dụ năm, tác giả đầu, hoặc DOI (Digital Object Identifier, mã
          định danh cố định của bài, ví dụ <code>10.1038/nature14539</code>) trỏ tới một bài khác. Mỗi nguồn có bảng đặt phần bạn dán cạnh phần
          tìm được, chỗ lệch được đánh dấu.
        </li>
        <li>
          <strong>Không tìm thấy</strong>: không có nguồn nào khớp ở những nơi web tra (Crossref, OpenAlex, và Open Library với sách). Điều đó chưa chắc là
          nguồn giả: có thể là sách, báo cáo hoặc nguồn tiếng Việt mà các cơ sở dữ liệu này không có. Chatbot AI đôi khi tạo ra trích dẫn kiểu
          này, nên bạn hãy tìm tên bài trên Google Scholar trước khi kết luận.
        </li>
        <li>
          <strong>Loại này không kiểm tra được ở đây</strong>: nguồn có vẻ là sách, chương sách, báo cáo hoặc trang web,
          và các cơ sở dữ liệu này không có đủ những loại đó. Điều đó không có nghĩa là nguồn có thật. Mỗi nguồn đều có
          kèm cách để bạn tự kiểm tra. Nguồn nào không rõ là loại gì thì vẫn báo “Không tìm thấy”.
        </li>
        <li>
          <strong>Đã bị rút lại</strong>: tạp chí đã rút bài. Đừng trích dẫn làm bằng chứng. Bạn mở thông báo rút bài để
          biết lý do. Công cụ tra việc này trong Crossref (gồm dữ liệu Retraction Watch) và OpenAlex. Hai nơi này có thể
          cập nhật chậm vài tuần và không có đủ mọi bài, nên không thấy cảnh báo chưa có nghĩa là bài chưa từng bị rút.
        </li>
      </ul>
      <h2>Về trích dẫn trong bài</h2>
      <p>
        Khi bạn dán toàn bộ bài viết, trình duyệt tự tìm chỗ danh mục tài liệu tham khảo bắt đầu, rồi đối chiếu với các
        trích dẫn trong bài. Công cụ
        đọc được kiểu tác giả và năm (APA, Harvard), số trong ngoặc (IEEE, và Vancouver khi danh mục có đánh số), và
        kiểu tác giả kèm số trang (MLA). Công cụ chưa đọc được chú thích cuối trang hay số nhỏ phía trên, và có thể sót
        trích dẫn viết theo cách lạ. “Hiệp định Paris (2015)” có thể chỉ là mốc thời gian: nếu không phải trích dẫn thì
        bạn bỏ qua.
      </p>
      <h2>Về phần tóm tắt</h2>
      <p>
        Dưới mỗi bài “Tìm thấy” có phần tóm tắt (abstract), để bạn xem bài có nói về điều mình trích không. Trang này
        không kết luận thay bạn, và tóm tắt chỉ là bản rút gọn, nên bạn đọc bài gốc trước khi trích dẫn. Tóm tắt lấy từ
        Crossref (do nhà xuất bản gửi lên), arXiv, hoặc OpenAlex khi bài có giấy phép mở. Nhiều nhà xuất bản không chia
        sẻ tóm tắt. Khi đó chỉ có link tới bài gốc, và điều này không có nghĩa là bài có vấn đề.
      </p>
      <h2>Về danh mục kiểu APA 7th</h2>
      <p>
        Danh mục theo <a href={STYLES.apa.guideUrl}>các ví dụ trên trang chính thức của APA Style</a> và được viết từ dữ
        liệu của từng bài trong cơ sở dữ liệu, không phải từ phần bạn dán vào. Cơ sở dữ liệu thiếu chi tiết nào thì chi
        tiết đó được bỏ ra, không tự đoán. Chỗ hay phải sửa nhất là chữ hoa trong tên bài, vì máy không phải lúc nào
        cũng phân biệt được tên riêng với từ thường. Nguồn “Không tìm thấy”, “Đã bị rút lại” và “Loại này không kiểm tra
        được ở đây” không bao giờ có trong danh mục.
      </p>
      <h2>Về danh mục kiểu MLA 9</h2>
      <p>
        Danh mục theo hướng dẫn của <a href={STYLES.mla.guideUrl}>MLA Style Center</a> và được viết từ cùng dữ liệu trong
        cơ sở dữ liệu. Tiêu đề danh mục là “Works Cited” (“Work Cited” khi chỉ có một nguồn). Nguồn có từ ba tác giả ghi
        tác giả đầu và “et al.” Thiếu chi tiết nào, ví dụ số trang, thì chi tiết đó được để trống và ghi rõ ngay dưới
        trích dẫn, để bạn xem bài gốc rồi thêm vào. MLA viết hoa các từ chính trong tên bài tiếng Anh. Máy không phải lúc
        nào cũng biết một từ ngắn được dùng theo nghĩa nào, nên bạn xem lại. Có tạp chí in cả tháng hoặc mùa: MLA yêu cầu
        ghi, nhưng cơ sở dữ liệu không cho biết trên số báo in gì, nên ở đây chỉ có năm.
      </p>
      <h2>Về file cho Zotero</h2>
      <p>
        File .bib (BibTeX) có đúng những nguồn trong danh mục APA và MLA. Trong Zotero, bạn chọn File, rồi Import, và chọn file
        này. Tên bài giữ nguyên chữ hoa như trong cơ sở dữ liệu, nên nếu dùng kiểu APA thì bạn đổi tên bài sang dạng
        “sentence case” trong Zotero. Bạn xem lại từng mục trước khi trích dẫn.
      </p>
      <h2>Về trích dẫn kiểu Harvard</h2>
      <p>
        Trích dẫn theo <a href={STYLES.harvard.guideUrl}>hướng dẫn Harvard công khai của UNSW</a> và được viết từ dữ liệu của
        bài trong cơ sở dữ liệu, không phải từ phần bạn dán vào. Harvard có nhiều phiên bản, nên bạn xem môn học của mình
        dùng bản nào. Bạn đối chiếu từng trích dẫn với bài gốc, vì dữ liệu có thể thiếu hoặc sai. Khi trích nguyên văn, diễn đạt lại
        hoặc tóm tắt, bạn thêm số trang vào trích dẫn trong bài, ví dụ (Karskens 1997, p. 23).
      </p>
      <p className="meta">
        Chỉ danh mục tài liệu tham khảo được gửi đi: tới web này, rồi được tra trong Crossref và OpenAlex. Với sách, tên sách và tác
        giả cũng được gửi tới Open Library. Với trang web, web này còn mở link để so tên trang. Web chỉ lưu danh mục khi bạn bấm “Lưu danh mục này”. Bài viết của bạn không được gửi đi đâu.
      </p>
    </>
  );
}
