"use client";
// Trích dẫn của một nguồn đã xác minh, theo kiểu đang chọn, nằm trong phần thu gọn dưới từng nguồn.
import { useCitationStyle } from "@/components/CitationStyle";
import { CitationLine, CopyButton } from "@/components/CopyCitation";
import { useT } from "@/components/LocaleProvider";
import { citationsHtml, citationText } from "@/lib/paper-check/cite-parts";
import { STYLES } from "@/lib/paper-check/cite-styles";
import type { PcEvent } from "@/lib/paper-check/outcome";
import type { RefResult } from "@/lib/paper-check/reference-lookup";

export function SourceCitation({ result, record }: { result: RefResult; record: (event: PcEvent) => () => void }) {
  const t = useT();
  const { style } = useCitationStyle();
  const { name, inTextTip, copyOneEvent } = STYLES[style];
  const citation = result.citations?.[style];
  if (!citation) return null;
  return (
    <details className="rc-more">
      <summary>{t(`${name} reference`, `Trích dẫn kiểu ${name}`)}</summary>
      {/* key: đổi kiểu thì câu "Đã sao chép" của kiểu cũ biến mất */}
      <div className="cite" key={style}>
        <h4>{t(`${name} reference`, `Trích dẫn kiểu ${name}`)}</h4>
        {result.status === "check" ? (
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
          onCopied={copyOneEvent && record(copyOneEvent)}
        />
        <p className="cite-intext">
          {t("In your text", "Trong bài viết")}: <strong>{citation.inText}</strong>
        </p>
        <CopyButton label={t("Copy in-text citation", "Sao chép trích dẫn trong bài")} text={citation.inText} />
        {inTextTip ? <p className="pc-detail">{inTextTip(t)}</p> : null}
        {citation.notes.length ? (
          <ul className="cite-notes">
            {citation.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </details>
  );
}
