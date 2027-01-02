"use client";
// Trang kết quả: những chỗ cần sửa lên trên cùng, xếp theo mức nghiêm trọng, mỗi chỗ kèm một việc phải làm.
import { useMemo, useState } from "react";
import Link from "@/components/SiteLink";
import { useLocale, useT } from "@/components/LocaleProvider";
import { translator } from "@/lib/i18n";
import { CitationList, CopyListButton } from "@/components/CitationList";
import { StylePicker, useCitationStyle } from "@/components/CitationStyle";
import { SourceCitation } from "@/components/SourceCitation";
import { BibButton, ZoteroExport } from "@/components/ZoteroExport";
import { PaperAbstract } from "@/components/PaperAbstract";
import { WritingHints } from "@/components/WritingHints";
import { HelpfulVote, PaperCheckActions } from "@/components/PaperCheckActions";
import { SaveList } from "@/components/SaveList";
import { ShareButton } from "@/components/ShareButton";
import { recordPaperCheckAction } from "@/app/[locale]/tools/paper-check/actions";
import { explainIssue, type IssueKind } from "@/lib/paper-check/citations";
import { citationList, countLeftOut } from "@/lib/paper-check/cite-list";
import { STYLES } from "@/lib/paper-check/cite-styles";
import { essayReport, type IssueRow, type Results, type SourceRow } from "@/lib/paper-check/essay-report";
import { summarize } from "@/lib/paper-check/list-summary";
import { isProse } from "@/lib/paper-check/only-references";
import type { PcEvent, PcResult } from "@/lib/paper-check/outcome";
import type { RefResult } from "@/lib/paper-check/reference-lookup";
import type { Compared } from "@/lib/paper-check/references";
import type { SaveOutcome } from "@/lib/saved-lists";
import { toolLink } from "@/lib/paper-check/share-list";
import { MAX_SOURCES, pickSendable, type SplitEssay } from "@/lib/paper-check/split-essay";

type Level = "red" | "caution" | "unknown" | "good";

export function CheckResults({
  split,
  allowed,
  results,
  outcome,
  message,
  shareUrl,
  list,
  saved,
  busy,
  onRetry,
  onAllow,
}: {
  split: SplitEssay;
  allowed: ReadonlySet<number>;
  results: Results;
  outcome: PcResult;
  message?: string;
  shareUrl?: string;
  list?: string;
  saved?: SaveOutcome;
  busy: boolean;
  onRetry: () => void;
  onAllow: (more: number[]) => void;
}) {
  const locale = useLocale();
  const t = translator(locale);
  const { references, body } = split;
  const report = useMemo(() => essayReport(references, results, body), [references, results, body]);
  const { held, over } = useMemo(() => pickSendable(references, allowed), [references, allowed]);
  // Câu văn thì không bao giờ có nút gửi; dòng thiếu tác giả hoặc năm thì người dùng tự quyết
  const odd = held.filter((i) => !isProse(references[i]));
  const summary = summarize(report, odd.length + over.length, locale);
  const checked = [...results.values()].filter((r) => r !== "failed");
  const listOnly = report.style === null;

  // Đếm lượt copy của từng kiểu: chỉ ghi loại nút, không ghi trích dẫn nào được chép
  const recordCopy = (event: PcEvent) => () =>
    void recordPaperCheckAction({ event, kind: "list", result: outcome }).catch(() => {});

  const counts: [number, string][] = [
    [report.retracted.length, t("Retracted", "Đã bị rút lại")],
    [report.notFound.length, t("Not found", "Không tìm thấy")],
    [report.check.length + report.details.length, t("Check this", "Cần xem lại")],
    [report.missing.length, t("Citations without a source", "Trích dẫn thiếu nguồn")],
    [report.uncited.length, t("Sources never cited", "Nguồn chưa được trích")],
    [report.unsupported.length, t("Types we can't check here", "Loại không kiểm tra được")],
  ];

  return (
    <section className="rc-results" aria-live="polite">
      <section className={`pc-overall lv-${summary.level}`}>
        <span className="pc-icon" aria-hidden="true">
          {{ red: "✕", caution: "!", clear: "✓", unknown: "?" }[summary.level]}
        </span>
        <div>
          <h2>{summary.headline}</h2>
          {counts.some(([n]) => n) ? (
            <ul>
              {counts.filter(([n]) => n).map(([n, name]) => (
                <li key={name}>
                  {name}: {n}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
      {/* "Tìm thấy" không phải lỗi, nên đứng thành nhãn riêng ngoài khung kết luận */}
      {report.found.length ? (
        <p className="rc-found-tag">
          <span aria-hidden="true">✓</span> {t("Found", "Tìm thấy")}: {report.found.length}
        </p>
      ) : null}

      {report.unchecked.length ? (
        <section className="box rc-retry" role="status">
          <p>
            {t(
              `${report.unchecked.length} ${report.unchecked.length === 1 ? "source" : "sources"} could not be checked because of a connection problem. The other results are kept.`,
              `${report.unchecked.length} nguồn chưa kiểm tra được do lỗi kết nối. Kết quả của các nguồn khác vẫn được giữ.`,
            )}
            {message ? ` ${message}` : ""}
          </p>
          <button type="button" className="btn" disabled={busy} onClick={onRetry}>
            {t("Try again", "Thử lại")}
          </button>
        </section>
      ) : null}
      {over.length ? (
        <p className="box">
          {t(
            `One check covers up to ${MAX_SOURCES} sources. The last ${over.length} were not checked: paste them on their own next.`,
            `Mỗi lần kiểm tra được tối đa ${MAX_SOURCES} nguồn. Còn ${over.length} nguồn cuối chưa kiểm tra, bạn dán riêng chúng vào lượt sau nhé.`,
          )}
        </p>
      ) : null}

      {list ? <SaveList key={list} list={list} before={saved} /> : null}
      <Exports results={checked} record={recordCopy} />
      {/* Hỏi ở đây vì danh sách bên dưới có thể rất dài, ít người kéo tới cuối */}
      {checked.length ? <HelpfulVote outcome={{ kind: "list", result: outcome }} /> : null}

      <Group title={t("Retracted", "Đã bị rút lại")} count={report.retracted.length}>
        {report.retracted.map((r) => (
          <Source key={r.index} row={r} level="red" record={recordCopy}
            todo={t("Don't use this paper as evidence. Replace it with another source.", "Đừng dùng bài này làm bằng chứng. Bạn thay bằng nguồn khác.")} />
        ))}
      </Group>
      <Group title={t("Not found", "Không tìm thấy")} count={report.notFound.length}>
        {report.notFound.map((r) => (
          <Source key={r.index} row={r} level="red" record={recordCopy}
            lead={t("“Not found” doesn't always mean fake.", "“Không tìm thấy” chưa chắc là nguồn giả.")} />
        ))}
      </Group>
      <Group title={t("Check this", "Cần xem lại")} count={report.check.length + report.details.length}>
        {[
          ...report.check.map((r) => (
            <Source key={r.index} row={r} level="caution" record={recordCopy}
              todo={
                // Lệch tên bài: bài tìm được có thể là bài khác, nên đừng bảo sửa danh mục theo nó
                r.result?.compare?.some((c) => c.field === "title" && c.differs)
                  ? t("If this is not your source, find the right one before you change your list.", "Nếu đây không phải nguồn của bạn, hãy tìm đúng nguồn trước khi sửa danh mục.")
                  : t("Compare it with the original paper, then correct your list.", "Bạn đối chiếu với bài gốc rồi sửa lại trong danh mục.")
              } />
          )),
          ...report.details.map((d) => <Citation key={`${d.issue.kind} ${d.issue.label}`} row={d} />),
        ]}
      </Group>
      <Group title={t("Citations without a source", "Trích dẫn thiếu nguồn")} count={report.missing.length}>
        {report.missing.map((m) => (
          <Citation key={m.issue.label} row={m} />
        ))}
      </Group>
      <Group title={t("Sources never cited", "Nguồn chưa được trích")} count={report.uncited.length}>
        {report.uncited.map((r) => (
          <li key={r.index} className="pc-signal lv-caution">
            <Raw row={r} />
            <p className="rc-todo">
              {t("Cite it where you used it, or take it off the list.", "Bạn trích dẫn ở chỗ đã dùng nguồn này, hoặc bỏ nó khỏi danh mục.")}
            </p>
          </li>
        ))}
      </Group>
      {report.style === "none" ? (
        <p className="box">
          {t(
            "No citations were found in your text, so it could not be compared with your list. This tool reads (Smith, 2020), Smith (2020), [1] and (Smith 45), but not footnotes or raised numbers.",
            "Web không thấy trích dẫn nào trong bài nên chưa đối chiếu được với danh mục. Công cụ đọc được (Smith, 2020), Smith (2020), [1] và (Smith 45), nhưng chưa đọc được chú thích cuối trang hay số nhỏ phía trên.",
          )}
        </p>
      ) : null}
      <Group title={t("Types we can't check here", "Loại không kiểm tra được")} count={report.unsupported.length}>
        {report.unsupported.map((r) => (
          <Source key={r.index} row={r} level="unknown" record={recordCopy}
            lead={t("Open the source yourself to make sure it is real.", "Bạn tự mở nguồn này để chắc là có thật.")} />
        ))}
      </Group>

      {odd.length ? (
        <section className="box">
          <h2 className="cm-title">{t("Lines we did not send", "Dòng chưa được gửi đi")}</h2>
          <p>
            {t(
              "These lines are under your reference list, but they don't look like a source, so they stayed in your browser.",
              "Các dòng này nằm trong danh mục tài liệu tham khảo nhưng không giống một nguồn, nên vẫn ở lại trong trình duyệt của bạn.",
            )}
          </p>
          <ul>
            {odd.map((i) => (
              <li key={i} className="rc-raw">
                {references[i]}
              </li>
            ))}
          </ul>
          <button type="button" className="chip sm" disabled={busy} onClick={() => onAllow(odd)}>
            {odd.length === 1 ? t("This is a source: check it", "Đây là nguồn, kiểm tra luôn") : t("These are sources: check them", "Đây là các nguồn, kiểm tra luôn")}
          </button>
        </section>
      ) : null}

      {report.found.length ? (
        <p className="rc-found-note">
          {t(
            "“Found” only means the source is real. It does not mean it is a good source, or that it says what you cite it for.",
            "“Tìm thấy” chỉ có nghĩa là nguồn có thật, không có nghĩa là nguồn tốt hay bạn đã trích đúng ý.",
          )}
        </p>
      ) : null}
      {report.found.length ? (
        <details className="rc-found">
          <summary>
            {t("Found", "Tìm thấy")}: {report.found.length}
            {listOnly ? null : (
              <span className="meta"> {t("Compare your sentences with the sources", "Đối chiếu câu bạn viết với tóm tắt của nguồn")}</span>
            )}
          </summary>
          {listOnly ? null : (
            <p className="meta">{t("Your answers stay in this browser and are not saved.", "Câu trả lời của bạn chỉ ở trong trình duyệt này và không được lưu lại.")}</p>
          )}
          <ol className="rc-list">
            {report.found.map((r) => (
              <Found key={r.index} row={r} listOnly={listOnly} record={recordCopy} />
            ))}
          </ol>
        </details>
      ) : null}

      {checked.length ? (
        <PaperCheckActions
          showVote={false}
          outcome={{ kind: "list", result: outcome }}
          shareUrl={shareUrl}
          shareTitle={t("Reference Check results · No Fear AI", "Kết quả kiểm tra trích dẫn · No Fear AI")}
          shareLabel={t("Send to your group", "Gửi cho bạn cùng nhóm")}
          shareNote={t(
            "The link contains only your reference list, not your essay. Anyone who opens it sees the list and gets the same check.",
            "Link chỉ chứa danh mục tài liệu tham khảo, không có bài viết. Ai mở link cũng thấy danh mục này và được kiểm tra lại giống như bạn.",
          )}
        />
      ) : null}
      {/* Lời nhắc quay lại và lời mời. Link ở đây là trang trống, không kèm danh mục của người dùng */}
      {checked.length ? (
        <section className="box rc-next">
          <p>
            {t(
              "Your next essay takes just one paste too. Save this page for then.",
              "Bài tiếp theo cũng kiểm tra trong một lần dán. Lưu trang này lại nhé.",
            )}
          </p>
          <p>
            <strong>{t("Is a classmate's essay due soon too? Send them this page.", "Bạn cùng lớp cũng sắp nộp? Gửi họ trang này.")}</strong>
          </p>
          <ShareButton
            url={toolLink(window.location.origin, locale)}
            title={t("Reference Check · No Fear AI", "Kiểm tra trích dẫn · No Fear AI")}
            label={t("Send this page", "Gửi trang này")}
            note={t("This link opens an empty page. Your reference list is not in it.", "Link này mở trang trống, không kèm danh mục của bạn.")}
          />
        </section>
      ) : null}
    </section>
  );
}

// Chọn kiểu trích dẫn, chép danh mục và tải file, đặt ngay dưới kết luận. Danh mục đầy đủ và các ghi chú nằm trong phần thu gọn.
function Exports({ results, record }: { results: RefResult[]; record: (event: PcEvent) => () => void }) {
  const t = useT();
  const { style } = useCitationStyle();
  // Không có nguồn nào kiểu này viết được (ví dụ Harvard chỉ lấy "Found") thì vẫn phải thấy nút đổi kiểu
  const all = citationList(results, "apa");
  if (!all.items.length) return null;
  const { items, leftOut } = citationList(results, style);
  const out = countLeftOut(leftOut);
  const toCheck = all.items.filter((i) => i.check).length;
  const { name, foundOnly } = STYLES[style];
  return (
    <section className="box rc-exports" aria-label={t("Copy your reference list", "Sao chép danh mục tài liệu tham khảo")}>
      <StylePicker />
      <div className="rc-buttons">
        <CopyListButton results={results} record={record} />
        <BibButton results={results} />
      </div>
      {out || toCheck ? (
        <p className="meta">
          {out ? t(`This list has ${items.length} of your ${items.length + out} sources. The reasons for the rest are below.`, `Danh mục chép ra có ${items.length} trong ${items.length + out} nguồn của bạn. Lý do các nguồn còn lại chưa có nằm ở dưới.`) : null}{" "}
          {toCheck
            ? t(
                `${foundOnly ? "The Zotero file includes" : `${name} and Zotero include`} ${toCheck} marked “Check this”: compare ${toCheck === 1 ? "it" : "them"} with the original first.`,
                `${foundOnly ? "File Zotero" : `${name} và Zotero`} có ${toCheck} nguồn “Cần xem lại”, bạn đối chiếu với bài gốc trước khi dùng.`,
              )
            : null}
        </p>
      ) : null}
      <details>
        <summary>{t("See the list, and why some sources are not in it", "Xem danh mục, và vì sao có nguồn chưa có trong đó")}</summary>
        {items.length ? <CitationList results={results} record={record} /> : null}
        <ZoteroExport results={results} />
      </details>
    </section>
  );
}

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (!count) return null;
  return (
    <section>
      <h2 className="cm-title">
        {title} ({count})
      </h2>
      <ol className="rc-list">{children}</ol>
    </section>
  );
}

const Raw = ({ row }: { row: SourceRow }) => (
  <p className="cm-source">
    {row.number ? `[${row.number}] ` : ""}
    {row.raw}
  </p>
);

function Sentences({ sentences }: { sentences: string[] }) {
  const t = useT();
  if (!sentences.length) return null;
  return (
    <div className="rc-where">
      <span className="meta">{t("In your essay:", "Trong bài của bạn:")}</span>
      {sentences.slice(0, 3).map((s) => (
        <blockquote key={s}>{s}</blockquote>
      ))}
      {sentences.length > 3 ? <span className="meta">{t(`and ${sentences.length - 3} more`, `và ${sentences.length - 3} câu khác`)}</span> : null}
    </div>
  );
}

function Facts({ row }: { row: SourceRow }) {
  const t = useT();
  const r = row.result!;
  const about = r.match ? [r.match.firstAuthor, r.match.journal, r.match.year].filter(Boolean).join(", ") : "";
  return (
    <>
      {r.match && !r.compare ? (
        <p className="pc-detail">
          <strong>{r.status === "found" ? t("Matches:", "Khớp với:") : t("Closest paper found:", "Bài gần nhất tìm được:")}</strong> {r.match.title}
          {about ? ` · ${about}` : ""}
        </p>
      ) : null}
      {r.notes.map((n) => (
        <p key={n} className="pc-detail rc-note">
          {n}
        </p>
      ))}
      {r.compare ? <Compare rows={r.compare} journal={r.match?.journal} /> : null}
    </>
  );
}

// Phần người dùng dán đặt cạnh bài tìm được, đánh dấu đúng dòng bị lệch
function Compare({ rows, journal }: { rows: Compared[]; journal?: string }) {
  const t = useT();
  const names = { title: t("Title", "Tên bài"), author: t("First author", "Tác giả đầu"), year: t("Year", "Năm"), doi: "DOI" };
  const none = <span className="rc-none">{t("not given", "không có")}</span>;
  return (
    <table className="rc-diff">
      <thead>
        <tr>
          <td />
          <th scope="col">{t("You pasted", "Bạn dán")}</th>
          <th scope="col">{t("We found", "Tìm được")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.field} className={r.differs ? "off" : undefined}>
            <th scope="row">
              {names[r.field]}
              {r.differs ? <span className="rc-off">{t("differs", "bị lệch")}</span> : null}
            </th>
            <td>{r.cited ?? none}</td>
            <td>
              {r.found ?? none}
              {r.field === "title" && journal ? <span className="rc-none"> · {journal}</span> : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Links({ row }: { row: SourceRow }) {
  const t = useT();
  const r = row.result!;
  if (!r.links?.length && !r.match) return null;
  return (
    <p className="pc-links">
      {r.links?.map((l) => (
        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow">
          {l.label} ↗
        </a>
      ))}
      {r.match ? (
        <Link href={`/tools/paper-check?q=${encodeURIComponent(r.match.doi)}`} target="_blank">
          {t("Full report for this paper", "Báo cáo đầy đủ về bài này")} →
        </Link>
      ) : null}
    </p>
  );
}

// lead: câu đứng trước phần giải thích; todo: việc phải làm, đứng sau lý do và bảng so sánh
function Source({ row, level, lead, todo, record }: { row: SourceRow; level: Level; lead?: string; todo?: string; record: (event: PcEvent) => () => void }) {
  const t = useT();
  return (
    <li className={`pc-signal lv-${level}`}>
      <Raw row={row} />
      {lead ? <p className="rc-todo">{lead}</p> : null}
      <Facts row={row} />
      {todo ? <p className="rc-todo">{todo}</p> : null}
      {row.uncited ? <p className="pc-detail">{t("Your text never cites this source either.", "Bài viết cũng chưa trích nguồn này.")}</p> : null}
      <Sentences sentences={row.sentences} />
      <SourceCitation result={row.result!} record={record} />
      <Links row={row} />
    </li>
  );
}

function Citation({ row: { issue, sentences, unsure } }: { row: IssueRow }) {
  const locale = useLocale();
  const t = translator(locale);
  // explainIssue() nói sai ở đâu; câu này nói phải làm gì
  const todo: Partial<Record<IssueKind, string>> = {
    year: t("Check the original, then correct the year in your text or in your list.", "Bạn xem bài gốc rồi sửa năm trong bài hoặc trong danh mục."),
    letter: t("Use the same letter in your text and in your list.", "Bạn ghi cùng một chữ cái trong bài và trong danh mục."),
    spelling: t("Check the original, then spell the name the same way in both places.", "Bạn xem bài gốc rồi viết tên giống nhau ở cả hai chỗ."),
    coauthor: t("Check the authors on the original, then correct your text or your list.", "Bạn xem tên các tác giả ở bài gốc rồi sửa trong bài hoặc trong danh mục."),
    order: t("Name the first author first, as in your list.", "Bạn ghi tác giả đầu trước, giống trong danh mục."),
  };
  return (
    <li className={`pc-signal lv-${issue.kind === "missing" && issue.sure ? "red" : "caution"}`}>
      <div className="pc-head">
        <p className="pc-title">{issue.label}</p>
        {unsure ? <span className="pc-badge lv-caution">{t("Check it yourself", "Cần tự xem")}</span> : null}
      </div>
      <p className="rc-todo">{explainIssue(issue, locale)}</p>
      {todo[issue.kind] ? <p className="pc-detail">{todo[issue.kind]}</p> : null}
      <Sentences sentences={sentences} />
    </li>
  );
}

const SHOWN = 3;

// Nguồn tìm thấy: câu người dùng viết đứng cạnh tóm tắt của nguồn. Người dùng tự trả lời, trang không chấm.
function Found({ row, listOnly, record }: { row: SourceRow; listOnly: boolean; record: (event: PcEvent) => () => void }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const r = row.result!;
  const abstract = r.match ? <PaperAbstract doi={r.match.doi} abstract={r.abstract} compare={!listOnly} /> : null;
  const shown = all ? row.sentences : row.sentences.slice(0, SHOWN);
  return (
    <li className="pc-signal lv-good">
      <Raw row={row} />
      <Facts row={row} />
      {row.sentences.length ? (
        <div className="rc-compare">
          <div>
            {shown.map((s) => (
              <Question key={s} sentence={s} />
            ))}
            {row.sentences.length > shown.length ? (
              <button type="button" className="abs-more" onClick={() => setAll(true)}>
                {t(`Show ${row.sentences.length - shown.length} more`, `Xem thêm ${row.sentences.length - shown.length} câu`)}
              </button>
            ) : null}
          </div>
          {abstract ?? (
            <p className="pc-detail">
              {t("We have no summary for this source. Open it with the link below.", "Nguồn này không có tóm tắt để hiện ở đây. Bạn mở nguồn ở link bên dưới.")}
            </p>
          )}
        </div>
      ) : (
        <>
          {listOnly || !row.uncited ? null : <p className="pc-detail">{t("Your text does not cite this source.", "Bài viết chưa trích nguồn này.")}</p>}
          {abstract}
        </>
      )}
      {r.match ? <WritingHints doi={r.match.doi} abstract={r.abstract} /> : null}
      <SourceCitation result={row.result!} record={record} />
      <Links row={row} />
    </li>
  );
}

type Answer = "yes" | "no" | "unsure";

// Câu trả lời chỉ nằm trong bộ nhớ của trang: không gửi đi, không lưu lại
function Question({ sentence }: { sentence: string }) {
  const t = useT();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const options: [Answer, string][] = [
    ["yes", t("Yes", "Có")],
    ["no", t("No", "Không")],
    ["unsure", t("Not sure", "Chưa chắc")],
  ];
  const ask = t("Does this source say that?", "Nguồn này có nói điều đó không?");
  return (
    <div className="rc-ask">
      <h4>{t("You wrote:", "Bạn viết:")}</h4>
      <blockquote>{sentence}</blockquote>
      <p>{ask}</p>
      <div className="rc-buttons" role="group" aria-label={ask}>
        {options.map(([value, name]) => (
          <button key={value} type="button" className={`chip sm${answer === value ? " on" : ""}`} aria-pressed={answer === value} onClick={() => setAnswer(answer === value ? null : value)}>
            {name}
          </button>
        ))}
      </div>
      {answer === "no" || answer === "unsure" ? (
        <p className="pc-detail" role="status">
          {answer === "no"
            ? t("Rewrite the sentence, or cite a source that does say it.", "Bạn sửa lại câu này, hoặc trích một nguồn có nói điều đó.")
            : t("Read the original paper before you hand it in.", "Bạn đọc bài gốc trước khi nộp.")}
        </p>
      ) : null}
    </div>
  );
}
