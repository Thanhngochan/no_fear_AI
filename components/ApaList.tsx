"use client";
// Danh mục tài liệu kiểu APA 7th dưới bảng kết quả, với nút "Copy as APA 7th".
import { BooksLeftOut } from "@/components/BooksLeftOut";
import { CitationLine, CopyButton } from "@/components/CopyCitation";
import { useT } from "@/components/LocaleProvider";
import { apaList, type ApaListResult } from "@/lib/paper-check/cite-apa";
import { citationsHtml, citationText } from "@/lib/paper-check/cite-parts";
import { sameInText } from "@/lib/paper-check/cite-harvard";
import type { RefResult } from "@/lib/paper-check/reference-lookup";

const countOut = (o: ApaListResult["leftOut"]) => Object.values(o).reduce((a, b) => a + b, 0);

export function ApaCopyButton({ results, onCopied }: { results: RefResult[]; onCopied?: () => void }) {
  const t = useT();
  const { items, leftOut } = apaList(results);
  if (!items.length) return null;
  const n = items.length;
  const out = countOut(leftOut);
  const citations = items.map((i) => i.citation);
  return (
    <CopyButton
      label={t("Copy as APA 7th", "Sao chép APA 7th")}
      text={citations.map(citationText).join("\n")}
      html={citationsHtml(citations)}
      copied={t(
        `Copied ${n} ${n === 1 ? "reference" : "references"}.${out ? ` ${out} left out.` : ""}`,
        `Đã sao chép ${n} trích dẫn.${out ? ` Bỏ ra ${out} nguồn.` : ""}`,
      )}
      onCopied={onCopied}
    />
  );
}

export function ApaList({ results, onCopied }: { results: RefResult[]; onCopied?: () => void }) {
  const t = useT();
  const { items, duplicates, leftOut } = apaList(results);
  if (!items.length) return null;

  const toCheck = items.filter((i) => i.check).length;
  const citations = items.map((i) => i.citation);
  const same = sameInText(citations);
  const why = [
    leftOut.notFound && t(`${leftOut.notFound} not found`, `${leftOut.notFound} không tìm thấy`),
    leftOut.retracted && t(`${leftOut.retracted} retracted`, `${leftOut.retracted} đã bị rút lại`),
    leftOut.unsupported &&
      t(
        `${leftOut.unsupported} ${leftOut.unsupported === 1 ? "book, report or web page" : "books, reports or web pages"} we can't check`,
        `${leftOut.unsupported} sách, báo cáo hoặc trang web chưa kiểm tra được`,
      ),
    leftOut.unsafe &&
      t(`${leftOut.unsafe} without a clear match or enough data`, `${leftOut.unsafe} chưa rõ là bài nào hoặc thiếu dữ liệu`),
    leftOut.error && t(`${leftOut.error} could not be checked`, `${leftOut.error} chưa kiểm tra được`),
  ].filter(Boolean);

  return (
    <section className="box cite-all">
      <h3>{t("Your APA 7th reference list", "Danh mục tài liệu tham khảo kiểu APA 7th")}</h3>
      {why.length ? (
        <p className="pc-detail">
          {t("Left out", "Đã bỏ ra")}: {why.join(", ")}.
        </p>
      ) : null}
      <BooksLeftOut count={leftOut.books} />
      {duplicates ? (
        <p className="pc-detail">
          {t(
            `${duplicates} repeated ${duplicates === 1 ? "reference is" : "references are"} listed once.`,
            `${duplicates} nguồn bị lặp chỉ ghi một lần.`,
          )}
        </p>
      ) : null}
      {toCheck ? (
        <p className="pc-detail">
          <strong>
            {t(
              `${toCheck} ${toCheck === 1 ? "reference is" : "references are"} marked “Check this”.`,
              `${toCheck} nguồn được đánh dấu “Cần xem lại”.`,
            )}
          </strong>{" "}
          {t(
            "Compare with the original paper before you use it, because some details differ from what you pasted.",
            "Bạn đối chiếu với bài gốc trước khi dùng, vì có chi tiết khác với phần bạn dán vào.",
          )}
        </p>
      ) : null}
      <div className="cite-list">
        {items.map(({ citation, check }) => (
          <div key={citation.doi} className="cite-item">
            <CitationLine citation={citation} />
            {check || citation.notes.length ? (
              <ul className="cite-notes">
                {check ? (
                  <li>
                    <strong>{t("Check this", "Cần xem lại")}</strong>
                  </li>
                ) : null}
                {citation.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
      <ApaCopyButton results={results} onCopied={onCopied} />
      <p className="pc-detail cite-remind">
        {t("Check capital letters and italics before you submit.", "Bạn kiểm tra lại chữ hoa và chữ in nghiêng trước khi nộp bài.")}
      </p>
      {same.length ? (
        <p className="pc-detail">
          {t(
            `More than one reference would be cited as ${same.join(" and ")}. If the authors are the same, add a, b, c after the year.`,
            `Có nhiều nguồn cùng được trích là ${same.join(" và ")}. Nếu cùng tác giả, bạn thêm a, b, c sau năm.`,
          )}
        </p>
      ) : null}
    </section>
  );
}
