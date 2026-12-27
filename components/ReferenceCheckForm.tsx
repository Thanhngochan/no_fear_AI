"use client";
// Ô dán danh sách tài liệu tham khảo và bảng kết quả từng trích dẫn.
import Link from "@/components/SiteLink";
import { useActionState, useEffect, useRef, useState } from "react";
import { translator, type Translate } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";
import { checkReferenceList, type ReferenceCheckState } from "@/app/[locale]/tools/reference-check/actions";
import type { RefResult, RefStatus } from "@/lib/paper-check/reference-lookup";
import { MAX_LIST_LENGTH, MAX_REFERENCES } from "@/lib/paper-check/references";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { summarizeList } from "@/lib/paper-check/list-summary";
import { decodeList, EXAMPLE_LIST, SHARE_PREFIX, shareLink } from "@/lib/paper-check/share-list";
import { PaperCheckActions } from "@/components/PaperCheckActions";
import { ApaList } from "@/components/ApaList";
import { HarvardList, HarvardReference } from "@/components/HarvardReference";
import { recordPaperCheckAction } from "@/app/[locale]/tools/paper-check/actions";
import type { PcEvent } from "@/lib/paper-check/outcome";

const statusOf = (t: Translate): Record<RefStatus, { label: string; level: string; icon: string }> => ({
  found: { label: t("Found", "Tìm thấy"), level: "clear", icon: "✓" },
  check: { label: t("Check this", "Cần xem lại"), level: "caution", icon: "!" },
  not_found: { label: t("Not found", "Không tìm thấy"), level: "red", icon: "✕" },
  retracted: { label: t("Retracted", "Đã bị rút lại"), level: "red", icon: "✕" },
  unsupported: { label: t("We can't check this type here", "Loại này không kiểm tra được ở đây"), level: "unknown", icon: "?" },
  error: { label: t("Could not check", "Chưa kiểm tra được"), level: "unknown", icon: "?" },
});

const ORDER: RefStatus[] = ["retracted", "not_found", "check", "unsupported", "found", "error"];

export function ReferenceCheckForm() {
  const locale = useLocale();
  const t = translator(locale);
  const [state, formAction, pending] = useActionState<ReferenceCheckState, FormData>(checkReferenceList, null);
  const [text, setText] = useState("");
  const [round, setRound] = useState(0);
  const [token, setToken] = useState<string | null>(null);
  // Vì sao ô đang có sẵn chữ: bấm "Try an example" hay mở link được chia sẻ
  const [notice, setNotice] = useState<"example" | "shared" | null>(null);
  const [autoRun, setAutoRun] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>();
  const form = useRef<HTMLFormElement>(null);
  const checkedText = useRef("");

  useEffect(() => {
    if (state) setRound((r) => r + 1);
  }, [state]);

  // Có chống bot (Turnstile) thì phải đợi mã xong mới tự gửi được
  const ready = !TURNSTILE_SITE_KEY || Boolean(token);

  // Mở link chia sẻ (#list=...): điền danh sách và kiểm tra lại ngay
  useEffect(() => {
    const { hash } = window.location;
    if (!hash.startsWith(SHARE_PREFIX)) return;
    let cancelled = false;
    void decodeList(hash.slice(SHARE_PREFIX.length)).then((list) => {
      if (cancelled || !list) return;
      setText(list);
      setNotice("shared");
      setAutoRun(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!autoRun || !ready || pending) return;
    setAutoRun(false);
    form.current?.requestSubmit();
  }, [autoRun, ready, pending]);

  // Có kết quả mới: tạo link chia sẻ cho đúng danh sách vừa kiểm tra
  useEffect(() => {
    setShareUrl(undefined);
    if (!state?.ok || !checkedText.current) return;
    let cancelled = false;
    void shareLink(window.location.origin, checkedText.current, locale)
      .then((url) => !cancelled && setShareUrl(url))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [state, locale]);

  function tryExample() {
    setText(EXAMPLE_LIST);
    setNotice("example");
    setAutoRun(true);
  }

  return (
    <>
      <form
        ref={form}
        action={formAction}
        onSubmit={() => {
          checkedText.current = text;
        }}
        className="box rc-form"
      >
        <div className="row rc-top">
          <label htmlFor="refs" className="lbl">
            {t(
              `Paste your reference list (one reference per line, up to ${MAX_REFERENCES})`,
              `Dán danh sách tài liệu tham khảo (mỗi nguồn một dòng, tối đa ${MAX_REFERENCES} nguồn)`,
            )}
          </label>
          <button type="button" className="chip sm" onClick={tryExample} disabled={pending}>
            {t("Try an example", "Thử một ví dụ")}
          </button>
        </div>
        {notice === "example" ? (
          <p className="meta rc-notice" role="status">
            {t(
              "Example list: two real papers, one retracted paper, and one reference we made up for this demo.",
              "Danh sách mẫu: hai bài có thật, một bài đã bị rút lại, và một trích dẫn mình tự bịa ra để minh hoạ.",
            )}
          </p>
        ) : notice === "shared" ? (
          <p className="meta rc-notice" role="status">
            {t(
              "Someone shared this reference list with you. It is checked again now, so the results are up to date.",
              "Có người chia sẻ danh sách này với bạn. Danh sách đang được kiểm tra lại ngay bây giờ nên kết quả là mới nhất.",
            )}
          </p>
        ) : null}
        <textarea
          id="refs"
          name="refs"
          required
          rows={10}
          maxLength={MAX_LIST_LENGTH}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setNotice(null);
          }}
          placeholder={
            "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539\nVaswani, A., et al. (2017). Attention is all you need. arXiv:1706.03762"
          }
        />
        <Turnstile key={round} onToken={setToken} />
        <div className="row">
          <span className="meta">
            {t(
              "Works with APA, Harvard, IEEE and Vancouver styles. DOIs make the check most reliable.",
              "Đọc được kiểu APA, Harvard, IEEE và Vancouver. Có DOI thì kết quả chắc chắn nhất.",
            )}
          </span>
          <button className="btn" disabled={pending || text.trim().length < 15}>
            {pending ? t("Checking… (up to a minute)", "Đang kiểm tra… (tối đa một phút)") : t("Check references", "Kiểm tra trích dẫn")}
          </button>
        </div>
        {state && !state.ok ? (
          <p className="err" role="status">
            {state.message}
          </p>
        ) : null}
      </form>
      {pending ? (
        <div className="empty" role="status">
          {t(
            "Checking each reference against Crossref, Retraction Watch and OpenAlex…",
            "Đang đối chiếu từng nguồn với Crossref, Retraction Watch và OpenAlex…",
          )}
        </div>
      ) : state?.ok ? (
        <Results results={state.results} skipped={state.skipped} outcome={state.outcome} shareUrl={shareUrl} />
      ) : null}
    </>
  );
}

function Results({
  results,
  skipped,
  outcome,
  shareUrl,
}: {
  results: RefResult[];
  skipped: number;
  outcome: Extract<ReferenceCheckState, { ok: true }>["outcome"];
  shareUrl?: string;
}) {
  const locale = useLocale();
  const t = translator(locale);
  const STATUS = statusOf(t);
  const count = (s: RefStatus) => results.filter((r) => r.status === s).length;
  const summary = summarizeList(results.map((r) => r.status), locale);
  // Đếm lượt copy để so APA với Harvard: chỉ ghi loại nút, không ghi trích dẫn nào được chép
  const recordCopy = (event: PcEvent) => () =>
    void recordPaperCheckAction({ event, kind: "list", result: outcome }).catch(() => {});
  return (
    <section className="rc-results" aria-live="polite">
      <section className={`pc-overall lv-${summary.level}`}>
        <span className="pc-icon" aria-hidden="true">
          {{ red: "✕", caution: "!", clear: "✓", unknown: "?" }[summary.level]}
        </span>
        <div>
          <h2>{summary.headline}</h2>
          {summary.note ? <p>{summary.note}</p> : null}
          <ul>
            {ORDER.filter((s) => count(s)).map((s) => (
              <li key={s}>
                {STATUS[s].label}: {count(s)}
              </li>
            ))}
          </ul>
          {skipped ? (
            <p>
              {t(
                `Only the first ${MAX_REFERENCES} references were checked. Paste the other ${skipped} in a second round.`,
                `Mới kiểm tra ${MAX_REFERENCES} nguồn đầu tiên. Bạn dán ${skipped} nguồn còn lại vào lượt sau nhé.`,
              )}
            </p>
          ) : null}
        </div>
      </section>

      <ol className="rc-list">
        {results.map((r, i) => (
          <li key={i} className={`pc-signal lv-${STATUS[r.status].level === "clear" ? "good" : STATUS[r.status].level}`}>
            <div className="pc-head">
              <h3>{t("Reference", "Trích dẫn")} {i + 1}</h3>
              <span className={`pc-badge lv-${STATUS[r.status].level === "clear" ? "good" : STATUS[r.status].level}`}>
                {STATUS[r.status].label}
              </span>
            </div>
            <p className="rc-raw">{r.raw}</p>
            {r.match ? (
              <p className="pc-detail">
                <strong>{r.status === "found" ? t("Matches:", "Khớp với:") : t("Closest paper found:", "Bài gần nhất tìm được:")}</strong> {r.match.title}
                {[r.match.firstAuthor, r.match.journal, r.match.year].filter(Boolean).length ? " · " : ""}
                {[r.match.firstAuthor, r.match.journal, r.match.year].filter(Boolean).join(", ")}
              </p>
            ) : null}
            {r.notes.map((n) => (
              <p key={n} className="pc-detail">
                {n}
              </p>
            ))}
            {r.status === "error" ? (
              <p className="pc-detail">
                {t(
                  "The paper databases did not answer in time. Try this reference again later.",
                  "Các cơ sở dữ liệu không trả lời kịp. Bạn thử lại nguồn này sau nhé.",
                )}
              </p>
            ) : null}
            {r.citation ? (
              <HarvardReference citation={r.citation} check={r.status === "check"} onCopied={recordCopy("copy_harvard_one")} />
            ) : null}
            {r.links?.length ? (
              <p className="pc-links">
                {r.links.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow">
                    {l.label} ↗
                  </a>
                ))}
              </p>
            ) : null}
            {r.match ? (
              <p className="pc-links">
                <Link href={`/tools/paper-check?q=${encodeURIComponent(r.match.doi)}`} target="_blank">
                  {t("Full report for this paper", "Báo cáo đầy đủ về bài này")} →
                </Link>
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      <ApaList results={results} onCopied={recordCopy("copy_apa")} />
      <HarvardList
        citations={results.flatMap((r) => (r.status === "found" && r.citation ? [r.citation] : []))}
        onCopied={recordCopy("copy_harvard")}
      />
      <PaperCheckActions
        outcome={{ kind: "list", result: outcome }}
        shareUrl={shareUrl}
        shareTitle={t("Reference Check results · No Fear AI", "Kết quả kiểm tra trích dẫn · No Fear AI")}
        shareLabel={t("Share these results", "Chia sẻ kết quả này")}
        shareNote={t(
          "The link contains your reference list. Anyone who opens it sees the list and gets the same check.",
          "Link có chứa danh sách của bạn. Ai mở link cũng thấy danh sách này và được kiểm tra lại giống như bạn.",
        )}
      />
    </section>
  );
}
