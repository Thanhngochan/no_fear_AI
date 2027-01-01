"use client";
// So trích dẫn trong bài với danh sách nguồn ở cuối bài.
// Bài viết không rời trình duyệt: ô dán chữ không nằm trong <form>, và file này không gọi server action hay fetch nào.
// Chỉ khi người dùng bấm "Check that these sources are real" thì danh sách nguồn (không có bài viết) mới sang Reference Check.
import { useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { translator } from "@/lib/i18n";
import {
  explainIssue,
  matchCitations,
  splitDocument,
  splitList,
  toLines,
  type CitationReport,
  type Entry,
  type Issue,
} from "@/lib/paper-check/citations";
import { dropNotes } from "@/lib/paper-check/drop-notes";
import { isProse, onlyReferences } from "@/lib/paper-check/only-references";
import { ownListLink } from "@/lib/paper-check/share-list";

const EXAMPLE = `Phones and sleep

Many students use their phones in bed. Smith and Lee (2020) found that this delays sleep by almost an hour, and later work agrees (Garcia et al., 2019; Okafor, 2021). The World Health Organization (2018) recommends a regular bedtime.

Not everyone is convinced. Tran (2018) saw no effect at all in a small group.

References

Garcia, M., Lopez, P., & Ruiz, A. (2019). Screens after dark. Journal of Example Studies, 28(4), 1–12.
Nguyen, H. (2017). Why we stay up late. Journal of Example Studies, 26(1), 3–9.
Smith, J., & Lee, K. (2020). Phones at bedtime. Journal of Example Studies, 29(2), 44–59.
Tran, H. (2017). No effect of phones. Journal of Example Studies, 26(3), 20–28.
World Health Organization. (2018). Sleep and health. Example Press.`;

type State = { report: CitationReport; list: string[] } | { need: "list" | "text" } | null;

export function CitationMatch() {
  const locale = useLocale();
  const t = translator(locale);
  const [text, setText] = useState("");
  const [ownList, setOwnList] = useState("");
  const [askList, setAskList] = useState(false);
  const [state, setState] = useState<State>(null);
  const [example, setExample] = useState(false);
  const out = useRef<HTMLDivElement>(null);

  function compare(essay: string, separate: string) {
    const doc = splitDocument(essay);
    const list = splitList(dropNotes(toLines(separate.trim() || (doc.list ?? ""))).join("\n")).filter((r) => !isProse(r));
    if (!list.length) {
      setAskList(true);
      setState({ need: "list" });
    } else if (!doc.body.length) {
      setState({ need: "text" });
    } else {
      setState({ report: matchCitations(doc.body, list), list });
    }
    requestAnimationFrame(() => out.current?.scrollIntoView({ block: "nearest" }));
  }

  return (
    <>
      <div className="box rc-form">
        <div className="row rc-top">
          <label htmlFor="essay" className="lbl">
            {t("Paste your whole text, with the reference list at the end", "Dán toàn bộ bài viết, kèm danh mục tài liệu tham khảo ở cuối")}
          </label>
          <button
            type="button"
            className="chip sm"
            onClick={() => {
              setText(EXAMPLE);
              setOwnList("");
              setAskList(false);
              setExample(true);
              compare(EXAMPLE, "");
            }}
          >
            {t("Try an example", "Thử một ví dụ")}
          </button>
        </div>
        {example ? (
          <p className="meta rc-notice" role="status">
            {t("Example text. We made up these sources for this demo.", "Bài mẫu. Các nguồn trong bài là do mình tự đặt ra để minh hoạ.")}
          </p>
        ) : null}
        <textarea
          id="essay"
          rows={12}
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setExample(false);
            setState(null);
          }}
        />
        {askList ? (
          <>
            <label htmlFor="own-list" className="lbl gap">
              {t("Paste your reference list here", "Dán danh mục tài liệu tham khảo vào đây")}
            </label>
            <textarea
              id="own-list"
              rows={6}
              autoComplete="off"
              value={ownList}
              onChange={(e) => {
                setOwnList(e.target.value);
                setState(null);
              }}
            />
          </>
        ) : null}
        <div className="row">
          <span className="meta">
            <strong>{t("Your text never leaves this browser.", "Bài viết của bạn không rời khỏi trình duyệt này.")}</strong>{" "}
            {t("It is compared on your own device and not sent to this site or anyone else.", "Việc đối chiếu được làm ngay trên máy bạn, không gửi tới web này hay bất kỳ đâu.")}
          </span>
          <button type="button" className="btn" disabled={text.trim().length < 30} onClick={() => compare(text, ownList)}>
            {t("Compare citations", "Đối chiếu trích dẫn")}
          </button>
        </div>
      </div>
      <div ref={out} aria-live="polite">
        {state && "need" in state ? (
          <p className="err" role="status">
            {state.need === "list"
              ? t(
                  "No reference list was found under a heading such as “References” or “Bibliography”. Paste the list in the second box, then compare again.",
                  "Không thấy danh mục tài liệu tham khảo dưới tiêu đề như “References”, “Bibliography” hay “Tài liệu tham khảo”. Bạn dán danh mục vào ô thứ hai rồi đối chiếu lại nhé.",
                )
              : t("Only a reference list was found. Paste the text that cites these sources too.", "Mới chỉ thấy danh mục tài liệu tham khảo. Bạn dán thêm phần bài viết có trích dẫn nhé.")}
          </p>
        ) : state ? (
          <Report report={state.report} list={state.list} example={example} />
        ) : null}
      </div>
    </>
  );
}

function Report({ report, list, example }: { report: CitationReport; list: string[]; example: boolean }) {
  const locale = useLocale();
  const t = translator(locale);
  const { missing, check, uncited, matched, cited } = report;

  if (report.style === "none") {
    return (
      <section className="pc-overall lv-unknown rc-results">
        <span className="pc-icon" aria-hidden="true">
          ?
        </span>
        <div>
          <h2>{t("No citations were found in your text", "Không thấy trích dẫn nào trong bài")}</h2>
          <p>
            {t(
              "This tool looks for citations such as (Smith, 2020), Smith (2020), [1] or (Smith 45). It cannot read styles that cite only in footnotes, or raised numbers, because copying turns those into ordinary digits.",
              "Công cụ tìm các dạng như (Smith, 2020), Smith (2020), [1] hoặc (Smith 45). Nó chưa đọc được kiểu chỉ ghi nguồn ở chú thích cuối trang, hay dùng số nhỏ phía trên, vì khi sao chép sang đây các số đó thành chữ số thường.",
            )}
          </p>
        </div>
      </section>
    );
  }

  const level = missing.length ? "red" : check.length || uncited.length ? "caution" : "clear";
  const rows: [number, string][] = [
    [missing.length, t("Not in your list", "Không có trong danh mục")],
    [check.length, t("Details differ", "Có chi tiết không khớp")],
    [uncited.length, t("In your list, never cited", "Có trong danh mục, không được nhắc tới")],
    [matched, t("Match", "Khớp")],
  ];
  // Chỉ những dòng đúng là trích dẫn mới được chuyển sang Reference Check
  const { send } = onlyReferences(list.map((text) => ({ text, inList: true })));

  return (
    <section className="rc-results">
      <section className={`pc-overall lv-${level}`}>
        <span className="pc-icon" aria-hidden="true">
          {{ red: "✕", caution: "!", clear: "✓" }[level]}
        </span>
        <div>
          <h2>
            {level === "clear"
              ? t("Every citation has a source, and every source is cited", "Trích dẫn nào cũng có nguồn, nguồn nào cũng được nhắc tới")
              : t(
                  `${cited} ${cited === 1 ? "citation" : "citations"} compared with ${list.length} ${list.length === 1 ? "source" : "sources"}`,
                  `Đã đối chiếu ${cited} trích dẫn với ${list.length} nguồn`,
                )}
          </h2>
          <ul>
            {rows.filter(([n]) => n).map(([n, name]) => (
              <li key={name}>
                {name}: {n}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Group title={t("Cited, but not in your list", "Có trích dẫn, không có trong danh mục")}>
        {missing.map((i) => (
          <IssueItem key={i.label} issue={i} level={i.sure ? "red" : "caution"} />
        ))}
      </Group>
      <Group title={t("Details differ", "Có chi tiết không khớp")}>
        {check.map((i) => (
          <IssueItem key={`${i.kind} ${i.label}`} issue={i} level="caution" showSources />
        ))}
      </Group>
      <Group title={t("In your list, never cited", "Có trong danh mục, không được nhắc tới")}>
        {uncited.map(({ entry, nameInText }) => (
          <li key={entry.index} className="pc-signal lv-caution">
            <Source entry={entry} />
            <p className="pc-detail">
              {nameInText
                ? t(
                    "This name appears in your text, but not as a citation with this year.",
                    "Tên này có trong bài, nhưng không ở dạng trích dẫn có đúng năm.",
                  )
                : t("Cite it where you used it, or take it off the list.", "Bạn trích dẫn ở chỗ đã dùng nguồn này, hoặc bỏ nó khỏi danh mục.")}
            </p>
          </li>
        ))}
      </Group>

      {send.length && !example ? <NextStep list={send.map((s) => s.text)} /> : null}
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode[] }) {
  if (!children.length) return null;
  return (
    <div>
      <h2 className="cm-title">{title}</h2>
      <ol className="rc-list">{children}</ol>
    </div>
  );
}

const Source = ({ entry }: { entry: Entry }) => (
  <p className="cm-source">
    {entry.number ? `[${entry.number}] ` : ""}
    {entry.raw}
  </p>
);

function IssueItem({ issue, level, showSources }: { issue: Issue; level: string; showSources?: boolean }) {
  const locale = useLocale();
  const t = translator(locale);
  const more = issue.places.length - 1;
  const [first] = issue.places;
  return (
    <li className={`pc-signal lv-${level}`}>
      <p className="pc-title">{issue.label}</p>
      <p className="rc-raw">
        {first.before}
        <mark className="cm-mark">{first.raw}</mark>
        {first.after}
        {more > 0 ? ` ${t(`(and ${more} more ${more === 1 ? "place" : "places"})`, `(và ${more} chỗ khác)`)}` : ""}
      </p>
      <p className="pc-detail">{explainIssue(issue, locale)}</p>
      {showSources ? issue.entries.slice(0, 4).map((e) => <Source key={e.index} entry={e} />) : null}
    </li>
  );
}

export function NextStep({ list }: { list: string[] }) {
  const locale = useLocale();
  const t = translator(locale);
  return (
    <section className="box">
      <h2 className="cm-title">{t("Next: can these sources be found?", "Bước tiếp theo: có tìm thấy các nguồn này không?")}</h2>
      <p>
        {t(
          "This page only compared names, years and numbers inside your own text. Reference Check looks each source up in Crossref and OpenAlex, and books in Open Library too.",
          "Trang này chỉ đối chiếu tên, năm và số thứ tự trong chính bài của bạn. Kiểm tra trích dẫn sẽ tra từng nguồn trong Crossref và OpenAlex, riêng sách thì tra thêm Open Library.",
        )}
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          // Mở thẻ mới ngay trong lượt bấm (nếu đợi nén xong mới mở, Safari sẽ chặn)
          const tab = window.open("", "_blank");
          void ownListLink(window.location.origin, list.join("\n\n"), locale).then((url) => {
            if (tab) {
              tab.opener = null;
              tab.location.replace(url);
            } else window.location.assign(url);
          });
        }}
      >
        {t("Look up these sources", "Tra cứu các nguồn này")}
      </button>
      <p className="meta">
        {t("This sends only the reference list, not your text. It opens in a new tab.", "Chỉ danh mục tài liệu tham khảo được gửi đi, không có bài viết. Kết quả mở ở thẻ mới.")}
      </p>
    </section>
  );
}
