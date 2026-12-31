"use client";
// Danh mục tài liệu theo kiểu đang chọn, với nút "Copy as APA 7th" (hoặc MLA 9, Harvard).
import { BooksLeftOut } from "@/components/BooksLeftOut";
import { useCitationStyle } from "@/components/CitationStyle";
import { CitationLine, CopyButton } from "@/components/CopyCitation";
import { useT } from "@/components/LocaleProvider";
import { citationList, countLeftOut, sameInText } from "@/lib/paper-check/cite-list";
import { citationsHtml, citationText } from "@/lib/paper-check/cite-parts";
import { STYLES } from "@/lib/paper-check/cite-styles";
import type { PcEvent } from "@/lib/paper-check/outcome";
import type { RefResult } from "@/lib/paper-check/reference-lookup";

type Props = { results: RefResult[]; record: (event: PcEvent) => () => void };

export function CopyListButton({ results, record }: Props) {
  const t = useT();
  const { style } = useCitationStyle();
  const { name, heading, copyListEvent } = STYLES[style];
  const { items, leftOut } = citationList(results, style);
  if (!items.length) return null;
  const n = items.length;
  const out = countLeftOut(leftOut);
  const citations = items.map((i) => i.citation);
  const title = heading(t, n);
  const top = title.copy ? title.text : undefined;
  return (
    <CopyButton
      key={style} // đổi kiểu thì câu "Đã sao chép" của kiểu cũ biến mất
      label={t(`Copy as ${name}`, `Sao chép ${name}`)}
      text={[...(top ? [top] : []), ...citations.map(citationText)].join("\n")}
      html={citationsHtml(citations, top)}
      copied={t(
        `Copied ${n} ${n === 1 ? "reference" : "references"}.${out ? ` ${out} left out.` : ""}`,
        `Đã sao chép ${n} trích dẫn.${out ? ` Bỏ ra ${out} nguồn.` : ""}`,
      )}
      onCopied={record(copyListEvent)}
    />
  );
}

export function CitationList({ results, record }: Props) {
  const t = useT();
  const { style } = useCitationStyle();
  const { heading, remind, sameInText: sameNote } = STYLES[style];
  const { items, duplicates, leftOut } = citationList(results, style);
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
    leftOut.pages && t(`${leftOut.pages} web ${leftOut.pages === 1 ? "page" : "pages"} (keep your own reference)`, `${leftOut.pages} trang web (bạn giữ trích dẫn đã viết)`),
    leftOut.unsafe &&
      t(`${leftOut.unsafe} without a clear match or enough data`, `${leftOut.unsafe} chưa rõ là bài nào hoặc thiếu dữ liệu`),
    leftOut.toCheck && t(`${leftOut.toCheck} marked “Check this”`, `${leftOut.toCheck} cần xem lại`),
    leftOut.error && t(`${leftOut.error} could not be checked`, `${leftOut.error} chưa kiểm tra được`),
  ].filter(Boolean);

  return (
    <section className="box cite-all">
      <h3>{heading(t, items.length).text}</h3>
      {why.length ? (
        <p className="pc-detail">
          {t("Not in this list", "Chưa có trong danh mục này")}: {why.join(", ")}.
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
          <div key={citation.doi || citation.sort} className="cite-item">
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
      <CopyListButton results={results} record={record} />
      {remind ? <p className="pc-detail cite-remind">{remind(t)}</p> : null}
      {same.length ? (
        <p className="pc-detail">{sameNote(t, same)}</p>
      ) : null}
    </section>
  );
}
