"use client";
// Một ô dán, một nút: dán cả bài hoặc chỉ danh sách nguồn. Dùng ở trang chủ và /tools/reference-check.
//
// Bài viết không rời trình duyệt. Ô dán không nằm trong <form> và không có "name", nên không có cách nào bị gửi nhầm.
// Chỗ duy nhất gửi dữ liệu đi là sendBatch(), và nó chỉ nhận các mục đã qua pickSendable() (lib/paper-check/split-essay.ts).
// Đừng ghi nội dung ô dán vào console, analytics, URL hay báo lỗi.
import { useEffect, useRef, useState } from "react";
import { translator } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";
import { CheckResults } from "@/components/CheckResults";
import { CitationStyleProvider } from "@/components/CitationStyle";
import { ShareButton } from "@/components/ShareButton";
import { StartPicker } from "@/components/StartPicker";
import { Turnstile, TURNSTILE_SITE_KEY } from "@/components/Turnstile";
import { checkReferenceList } from "@/app/[locale]/tools/reference-check/actions";
import type { Results } from "@/lib/paper-check/essay-report";
import { exampleEssay } from "@/lib/paper-check/example-essay";
import type { PcResult } from "@/lib/paper-check/outcome";
import type { RefResult } from "@/lib/paper-check/reference-lookup";
import { MAX_LIST_LENGTH } from "@/lib/paper-check/references";
import { applyMeParam, countCheckRun } from "@/lib/check-visits";
import { decodeList, OWN_PREFIX, SHARE_PREFIX, shareLink, toolLink } from "@/lib/paper-check/share-list";
import { HANDOFF_PARAM, takeList } from "@/lib/list-handoff";
import { countSources, saveList, type SaveOutcome } from "@/lib/saved-lists";
import { createClient } from "@/lib/supabase/client";
import { batchText, pickSendable, splitEssay, toBatches, type SplitEssay } from "@/lib/paper-check/split-essay";

type Run = {
  split: SplitEssay;
  allowed: ReadonlySet<number>; // mục bộ lọc giữ lại mà người dùng đã bấm cho gửi
  results: Results;
  outcome: PcResult; // cho thống kê: chỉ là loại kết quả, không có nội dung
  message?: string; // máy chủ từ chối một đợt vì sao
  shareUrl?: string;
  list?: string; // đúng những nguồn đã gửi, cho nút lưu; bài mẫu thì không có
  saved?: SaveOutcome; // vừa lưu xong lúc quay về từ trang đăng nhập
};

// Điều đáng lo nhất trong các đợt, theo cùng thứ tự với summarize() trong check-list.ts
const WORST: PcResult[] = ["red", "title_none", "title_close", "clear", "error"];
const worst = (a: PcResult, b: PcResult) => (WORST.indexOf(a) <= WORST.indexOf(b) ? a : b);

const TOKEN_WAIT_MS = 60_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function ReferenceCheckForm({ autoExample = false }: { autoExample?: boolean }) {
  const locale = useLocale();
  const t = translator(locale);
  const [text, setText] = useState("");
  // Vì sao ô đang có sẵn chữ: bấm "Try an example" hay mở link được chia sẻ
  const [notice, setNotice] = useState<"example" | "shared" | "saved" | null>(null);
  // Vừa mở trang bằng ?me=1 hoặc ?me=0 (lib/check-visits.ts)
  const [me, setMe] = useState<ReturnType<typeof applyMeParam>>(null);
  const [picker, setPicker] = useState<{ text: string; guess: number | null } | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [round, setRound] = useState(0);
  // Chỉ biết được sau khi trang đã mở, nên máy chủ không vẽ nút gửi link
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const token = useRef<string | null>(null);
  const busy = useRef(false);
  const sample = useRef(false);
  const restored = useRef<SaveOutcome | undefined>(undefined);
  const out = useRef<HTMLDivElement>(null);
  const pending = progress !== null;

  // Mỗi mã chống bot chỉ dùng được một lần, nên mỗi đợt phải đợi một mã mới
  async function takeToken(): Promise<string | null> {
    if (!TURNSTILE_SITE_KEY) return null;
    for (const end = Date.now() + TOKEN_WAIT_MS; !token.current && Date.now() < end; ) await sleep(200);
    const value = token.current;
    token.current = null;
    return value;
  }

  // Chỗ DUY NHẤT gửi dữ liệu đi. `references` là danh sách nguồn, không bao giờ là bài viết
  async function sendBatch(references: string[], batch: number[]) {
    const data = new FormData();
    data.set("refs", batchText(references, batch));
    const code = await takeToken();
    if (code) data.set("cf-turnstile-response", code);
    try {
      return await checkReferenceList(null, data);
    } catch {
      return null; // mất mạng, hoặc máy chủ quá giờ
    } finally {
      if (TURNSTILE_SITE_KEY) setRound((r) => r + 1);
    }
  }

  async function check(split: SplitEssay, allowed: ReadonlySet<number>, before?: Run) {
    if (busy.current) return;
    busy.current = true;
    setPicker(null);
    if (!before) setRun(null);

    const { references } = split;
    const { send } = pickSendable(references, allowed);
    const results = new Map<number, RefResult | "failed">(before?.results);
    // Lần thử lại chỉ gửi những nguồn chưa có kết quả
    const todo = send.filter((i) => {
      const r = results.get(i);
      return !r || r === "failed" || r.status === "error";
    });
    let outcome: PcResult = before?.outcome ?? "error";
    let message: string | undefined;
    let done = 0;
    setProgress({ done, total: todo.length });
    // Chạy lần lượt từng đợt. Một đợt lỗi thì vẫn chạy tiếp các đợt sau
    for (const batch of toBatches(references, todo)) {
      const answer = await sendBatch(references, batch);
      if (answer?.ok && answer.results.length === batch.length) {
        batch.forEach((i, n) => results.set(i, answer.results[n]));
        outcome = worst(outcome, answer.outcome);
      } else {
        batch.forEach((i) => results.set(i, "failed"));
        if (answer && !answer.ok) message = answer.message;
      }
      done += batch.length;
      setProgress({ done, total: todo.length });
    }

    // Link chia sẻ chỉ chứa đúng những nguồn đã gửi. Danh sách quá dài thì không vừa một link
    const shared = batchText(references, send);
    const shareUrl =
      send.length && shared.length <= MAX_LIST_LENGTH
        ? await shareLink(window.location.origin, shared, locale).catch(() => undefined)
        : undefined;
    busy.current = false;
    setProgress(null);
    setRun({ split, allowed, results, outcome, message, shareUrl, list: send.length && !sample.current ? shared : undefined, saved: restored.current });
    if (!before) requestAnimationFrame(() => out.current?.scrollIntoView({ block: "start" }));
  }

  function start(value: string) {
    const split = splitEssay(value);
    // Không chắc thì hỏi trước, chưa gửi gì
    if (split.confidence === "high" && pickSendable(split.references).send.length) return void check(split, new Set());
    setRun(null);
    setPicker({ text: value, guess: split.start });
    requestAnimationFrame(() => out.current?.scrollIntoView({ block: "nearest" }));
  }

  // Chỉ nút "Kiểm tra" mới được đếm. Bài mẫu, link chia sẻ tự chạy và "thử lại" không đi qua đây
  function pressCheck() {
    sample.current = notice === "example";
    restored.current = undefined;
    if (notice !== "example") countCheckRun();
    start(text);
  }

  function tryExample() {
    const value = exampleEssay(locale);
    sample.current = true;
    restored.current = undefined;
    setText(value);
    setNotice("example");
    start(value);
  }

  // Danh mục đã lưu vừa được mở lại, hoặc danh mục đang chờ lưu khi người dùng vừa đăng nhập xong (lib/list-handoff.ts)
  async function openHandoff() {
    window.history.replaceState(window.history.state, "", window.location.pathname);
    const handoff = takeList(window.localStorage);
    if (!handoff) return;
    setText(handoff.text);
    if (handoff.todo === "save") restored.current = await saveList(createClient(), handoff.text, countSources(handoff.text));
    else restored.current = "saved";
    setNotice(restored.current === "saved" && handoff.todo === "save" ? "saved" : null);
    start(handoff.text);
  }

  // Mở link chia sẻ (#list=...) hoặc ?example=1: điền sẵn và kiểm tra ngay
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    try {
      setMe(applyMeParam(window.localStorage, window.location.search));
    } catch {
      // trình duyệt chặn localStorage: cũng không có gì được đếm
    }
    const { hash } = window.location;
    const prefix = [SHARE_PREFIX, OWN_PREFIX].find((p) => hash.startsWith(p));
    if (!prefix) {
      if (new URLSearchParams(window.location.search).has(HANDOFF_PARAM)) return void openHandoff();
      if (autoExample) tryExample();
      return;
    }
    void decodeList(hash.slice(prefix.length)).then((list) => {
      if (!list) return;
      setText(list);
      setNotice(prefix === SHARE_PREFIX ? "shared" : null);
      start(list);
    });
    // Chỉ chạy một lần khi mở trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Chữ gợi ý tự gõ ra một lần khi mở trang /tools/reference-check. Ở trang chủ thì hiện đủ ngay để luôn đọc được. Sửa thẳng trên ô, không qua state, để cả form không phải vẽ lại theo từng chữ
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || el.value || el.closest(".hero-check") || autoExample || window.location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const full = el.placeholder;
    const stop = () => {
      clearInterval(timer);
      el.placeholder = full;
    };
    let n = 0;
    el.placeholder = "";
    const timer = setInterval(() => {
      n += 1;
      if (n >= full.length) return stop();
      el.placeholder = full.slice(0, n);
    }, 24);
    // Bấm vào ô thì hiện đủ luôn, không bắt người dùng đợi
    el.addEventListener("focus", stop, { once: true });
    return () => {
      el.removeEventListener("focus", stop);
      stop();
    };
    // Chỉ chạy một lần khi mở trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = t("Check my sources", "Kiểm tra nguồn của mình");
  const empty = !text && !run && !pending;
  return (
    <>
      <div className="box rc-form">
        <div className="row rc-top">
          <label htmlFor="refs" className="lbl">
            <span className="on-wide">{t("Paste your essay, or just the reference list", "Dán toàn bộ bài viết, hoặc chỉ danh mục tài liệu tham khảo")}</span>
            <span className="on-phone">{t("Paste essay or list", "Dán bài hoặc danh mục")}</span>
          </label>
          <button type="button" className="chip sm" onClick={tryExample} disabled={pending}>
            {t("Try an example", "Thử một ví dụ")}
          </button>
        </div>
        {me ? (
          <p className="meta rc-notice" role="status">
            {me === "off"
              ? t(
                  "Checks from this browser are no longer counted. Open the page with ?me=0 to count them again.",
                  "Trình duyệt này không còn được đếm nữa. Muốn đếm trở lại, mở trang với ?me=0.",
                )
              : me === "on"
                ? t("Checks from this browser are counted again.", "Trình duyệt này được đếm trở lại.")
                : t(
                    "This browser blocks storage, so nothing here is counted.",
                    "Trình duyệt này chặn lưu dữ liệu nên không có gì được đếm.",
                  )}
          </p>
        ) : null}
        {notice === "example" ? (
          <p className="meta rc-notice" role="status">
            {t(
              "A made-up essay. Its list has two real papers, one retracted paper and one source we invented.",
              "Bài viết mẫu. Danh mục có hai bài có thật, một bài đã bị rút lại và một nguồn mình tự đặt ra để minh hoạ.",
            )}
          </p>
        ) : notice === "saved" ? (
          <p className="okm rc-notice" role="status">
            {t("You are signed in and this list is saved. Checking it again now.", "Bạn đã đăng nhập và danh mục này đã được lưu. Web đang kiểm tra lại.")}
          </p>
        ) : notice === "shared" ? (
          <p className="meta rc-notice" role="status">
            {t(
              "Someone shared this reference list with you. It is checked again now, so the results are up to date.",
              "Có người chia sẻ danh mục này với bạn. Danh mục đang được kiểm tra lại ngay bây giờ nên kết quả là mới nhất.",
            )}
          </p>
        ) : null}
        {/* spellCheck tắt: chế độ soát chính tả nâng cao của trình duyệt có thể gửi chữ trong ô đi nơi khác */}
        <textarea
          id="refs"
          ref={box}
          rows={10}
          autoComplete="off"
          spellCheck={false}
          readOnly={pending}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setNotice(null);
            setPicker(null);
          }}
          placeholder={t(
            "Many students use their phones in bed (Smith & Lee, 2020)…\n\nReferences\nSmith, J., & Lee, K. (2020). …",
            "Nhiều sinh viên dùng điện thoại trên giường (Smith & Lee, 2020)…\n\nTài liệu tham khảo\nSmith, J., & Lee, K. (2020). …",
          )}
        />
        <Turnstile
          key={round}
          onToken={(value) => {
            token.current = value;
          }}
        />
        <div className="row rc-go">
          <p className="rc-private">
            {t(
              "Only your reference list is sent for checking. Your essay stays in your browser.",
              "Chỉ danh mục tài liệu tham khảo được gửi đi kiểm tra. Bài viết ở lại trong trình duyệt của bạn.",
            )}
          </p>
          <button type="button" className="btn" disabled={pending || text.trim().length < 15} onClick={pressCheck}>
            {pending ? t("Checking…", "Đang kiểm tra…") : label}
          </button>
        </div>
        {/* Phần lớn người đến từ mạng xã hội mở bằng điện thoại, lúc đó bài viết lại nằm trên máy tính */}
        {empty && origin ? (
          <div className="rc-phone rc-later">
            <p>
              {t(
                "No list with you? Paste one source that ChatGPT gave you.",
                "Chưa có danh mục trong tay? Dán thử một nguồn ChatGPT đưa cho bạn.",
              )}
            </p>
            <p>{t("Is your essay on your computer? Send yourself this page and open it there.", "Bài nằm trên máy tính? Gửi trang này cho chính mình rồi mở ở đó.")}</p>
            <ShareButton
              url={toolLink(origin, locale)}
              title={t("Reference Check · No Fear AI", "Kiểm tra trích dẫn · No Fear AI")}
              label={t("Send it to myself", "Gửi cho mình")}
            />
          </div>
        ) : null}
      </div>
      <div ref={out} className="rc-out">
        {progress ? (
          <div className="empty" role="status">
            <p>
              <strong>
                {t(`Checked ${progress.done}/${progress.total} sources`, `Đã kiểm tra ${progress.done}/${progress.total} nguồn`)}
              </strong>
            </p>
            <progress max={progress.total || 1} value={progress.done} />
            <p className="meta">
              {t(
                "Looking them up in Crossref, Retraction Watch, OpenAlex and Open Library. Every 25 sources can take up to a minute.",
                "Đang tra trong Crossref, Retraction Watch, OpenAlex và Open Library. Mỗi 25 nguồn có thể mất tới một phút.",
              )}
            </p>
          </div>
        ) : null}
        {picker ? <StartPicker key={picker.text} text={picker.text} guess={picker.guess} onCheck={(split, allowed) => void check(split, allowed)} /> : null}
        {run ? (
          <CitationStyleProvider>
            <CheckResults
              {...run}
              busy={pending}
              onRetry={() => void check(run.split, run.allowed, run)}
              onAllow={(more) => void check(run.split, new Set([...run.allowed, ...more]), run)}
            />
          </CitationStyleProvider>
        ) : null}
      </div>
    </>
  );
}
