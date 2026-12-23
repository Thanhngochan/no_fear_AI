"use client";
// Ô dán danh sách tài liệu tham khảo và bảng kết quả từng trích dẫn.
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { checkReferenceList, type ReferenceCheckState } from "@/app/tools/reference-check/actions";
import type { RefResult, RefStatus } from "@/lib/paper-check/reference-lookup";
import { MAX_LIST_LENGTH, MAX_REFERENCES } from "@/lib/paper-check/references";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { summarizeList } from "@/lib/paper-check/list-summary";
import { decodeList, EXAMPLE_LIST, SHARE_PREFIX, shareLink } from "@/lib/paper-check/share-list";
import { PaperCheckActions } from "@/components/PaperCheckActions";
import { HarvardList, HarvardReference } from "@/components/HarvardReference";

const STATUS: Record<RefStatus, { label: string; level: string; icon: string }> = {
  found: { label: "Found", level: "clear", icon: "✓" },
  check: { label: "Check this", level: "caution", icon: "!" },
  not_found: { label: "Not found", level: "red", icon: "✕" },
  retracted: { label: "Retracted", level: "red", icon: "✕" },
  error: { label: "Could not check", level: "unknown", icon: "?" },
};

const ORDER: RefStatus[] = ["retracted", "not_found", "check", "found", "error"];

export function ReferenceCheckForm() {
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
    void shareLink(window.location.origin, checkedText.current)
      .then((url) => !cancelled && setShareUrl(url))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [state]);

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
            Paste your reference list (one reference per line, up to {MAX_REFERENCES})
          </label>
          <button type="button" className="chip sm" onClick={tryExample} disabled={pending}>
            Try an example
          </button>
        </div>
        {notice === "example" ? (
          <p className="meta rc-notice" role="status">
            Example list: two real papers, one retracted paper, and one reference we made up for this demo.
          </p>
        ) : notice === "shared" ? (
          <p className="meta rc-notice" role="status">
            Someone shared this reference list with you. It is checked again now, so the results are up to date.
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
          <span className="meta">Works with APA, Harvard, IEEE and Vancouver styles. DOIs make the check most reliable.</span>
          <button className="btn" disabled={pending || text.trim().length < 15}>
            {pending ? "Checking… (up to a minute)" : "Check references"}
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
          Checking each reference against Crossref, Retraction Watch and OpenAlex…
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
  const count = (s: RefStatus) => results.filter((r) => r.status === s).length;
  const summary = summarizeList(results.map((r) => r.status));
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
              Only the first {MAX_REFERENCES} references were checked. Paste the other {skipped} in a second round.
            </p>
          ) : null}
        </div>
      </section>

      <ol className="rc-list">
        {results.map((r, i) => (
          <li key={i} className={`pc-signal lv-${STATUS[r.status].level === "clear" ? "good" : STATUS[r.status].level}`}>
            <div className="pc-head">
              <h3>Reference {i + 1}</h3>
              <span className={`pc-badge lv-${STATUS[r.status].level === "clear" ? "good" : STATUS[r.status].level}`}>
                {STATUS[r.status].label}
              </span>
            </div>
            <p className="rc-raw">{r.raw}</p>
            {r.match ? (
              <p className="pc-detail">
                <strong>{r.status === "found" ? "Matches:" : "Closest paper found:"}</strong> {r.match.title}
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
              <p className="pc-detail">The paper databases did not answer in time. Try this reference again later.</p>
            ) : null}
            {r.citation ? <HarvardReference citation={r.citation} check={r.status === "check"} /> : null}
            {r.match ? (
              <p className="pc-links">
                <Link href={`/tools/paper-check?q=${encodeURIComponent(r.match.doi)}`} target="_blank">
                  Full report for this paper →
                </Link>
              </p>
            ) : null}
          </li>
        ))}
      </ol>
      <HarvardList citations={results.flatMap((r) => (r.status === "found" && r.citation ? [r.citation] : []))} />
      <PaperCheckActions
        outcome={{ kind: "list", result: outcome }}
        shareUrl={shareUrl}
        shareTitle="Reference Check results · No Fear AI"
        shareLabel="Share these results"
        shareNote="The link contains your reference list. Anyone who opens it sees the list and gets the same check."
      />
    </section>
  );
}
