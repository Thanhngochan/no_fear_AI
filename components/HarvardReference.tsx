"use client";
// Trích dẫn kiểu Harvard (theo hướng dẫn của UNSW) dưới mỗi nguồn đã xác minh, và nút copy cả danh mục.
import { useT } from "@/components/LocaleProvider";
import { BooksLeftOut } from "@/components/BooksLeftOut";
import { CitationLine, CopyButton } from "@/components/CopyCitation";
import { referenceList, sameInText, type HarvardCitation } from "@/lib/paper-check/cite-harvard";
import { citationsHtml, citationText } from "@/lib/paper-check/cite-parts";

export function HarvardReference({ citation, check, onCopied }: { citation: HarvardCitation; check: boolean; onCopied?: () => void }) {
  const t = useT();
  return (
    <div className="cite">
      <h4>{t("Harvard reference", "Trích dẫn kiểu Harvard")}</h4>
      {check ? (
        <p className="pc-detail">
          {t(
            "This is for the paper found in the database, not for the details you pasted. Use it only if this is the paper you read.",
            "Đây là trích dẫn của bài tìm được trong cơ sở dữ liệu, không phải của phần bạn dán vào. Chỉ dùng nếu đúng là bài bạn đã đọc.",
          )}
        </p>
      ) : null}
      <CitationLine citation={citation} />
      <CopyButton
        label={t("Copy reference", "Sao chép trích dẫn")}
        text={citationText(citation)}
        html={citationsHtml([citation])}
        onCopied={onCopied}
      />
      <p className="cite-intext">
        {t("In your text", "Trong bài viết")}: <strong>{citation.inText}</strong>
      </p>
      <CopyButton label={t("Copy in-text citation", "Sao chép trích dẫn trong bài")} text={citation.inText} />
      {citation.notes.length ? (
        <ul className="cite-notes">
          {citation.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function HarvardCopyButton({ citations, label, onCopied }: { citations: HarvardCitation[]; label?: string; onCopied?: () => void }) {
  const t = useT();
  const list = referenceList(citations);
  if (!list.length) return null;
  return (
    <CopyButton
      label={label ?? t("Copy as Harvard", "Sao chép Harvard")}
      text={list.map(citationText).join("\n")}
      html={citationsHtml(list)}
      copied={t(`Copied ${list.length} ${list.length === 1 ? "reference" : "references"}.`, `Đã sao chép ${list.length} trích dẫn.`)}
      onCopied={onCopied}
    />
  );
}

// books: số sách "Found" không có trích dẫn, nên không có trong danh mục
export function HarvardList({ citations, books, onCopied }: { citations: HarvardCitation[]; books: number; onCopied?: () => void }) {
  const t = useT();
  const list = referenceList(citations);
  if (list.length < 2) return null;
  const same = sameInText(list);
  return (
    <section className="box cite-all">
      <h3>{t("Your Harvard reference list", "Danh mục tài liệu tham khảo kiểu Harvard")}</h3>
      <p className="pc-detail">
        {t(
          `${list.length} references marked “Found”, in alphabetical order. Anything marked “Check this”, “Not found” or “Retracted” is left out.`,
          `Gồm ${list.length} nguồn được đánh dấu “Tìm thấy”, xếp theo thứ tự ABC. Nguồn “Cần xem lại”, “Không tìm thấy” hoặc “Đã bị rút lại” không có trong danh mục.`,
        )}
      </p>
      <BooksLeftOut count={books} />
      <div className="cite-list">
        {list.map((c) => (
          <CitationLine key={c.doi} citation={c} />
        ))}
      </div>
      <HarvardCopyButton citations={citations} label={t(`Copy all ${list.length} references`, `Sao chép cả ${list.length} trích dẫn`)} onCopied={onCopied} />
      {same.length ? (
        <p className="pc-detail">
          {t(
            `More than one reference has the in-text citation ${same.join(" and ")}. Add a, b, c after the year, both in your text and in the list.`,
            `Có nhiều nguồn trùng trích dẫn trong bài ${same.join(" và ")}. Bạn thêm a, b, c sau năm, cả trong bài viết và trong danh mục.`,
          )}
        </p>
      ) : null}
    </section>
  );
}
