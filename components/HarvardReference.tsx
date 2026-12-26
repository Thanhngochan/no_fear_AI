"use client";
// Trích dẫn kiểu Harvard (theo hướng dẫn của UNSW) dưới mỗi nguồn đã xác minh, và nút copy cả danh mục.
import { useEffect, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import {
  citationsHtml,
  citationText,
  referenceList,
  sameInText,
  type HarvardCitation,
} from "@/lib/paper-check/cite-harvard";

// Copy kèm HTML để dán vào Word / Google Docs vẫn giữ chữ nghiêng; trình duyệt cũ thì copy chữ thường
async function copyText(text: string, html?: string): Promise<boolean> {
  if (html && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([text], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" }),
        }),
      ]);
      return true;
    } catch {
      // thử lại bằng writeText bên dưới
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function CopyButton({ label, ariaLabel, text, html }: { label: string; ariaLabel?: string; text: string; html?: string }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");

  useEffect(() => {
    if (state !== "copied") return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <span className="cite-copy">
      <button
        type="button"
        className="chip sm"
        aria-label={ariaLabel}
        onClick={async () => setState((await copyText(text, html)) ? "copied" : "blocked")}
      >
        {label}
      </button>
      <span className="meta" role="status">
        {state === "copied"
          ? t("Copied.", "Đã chép.")
          : state === "blocked"
            ? t("Your browser blocked copying. Select the text and copy it.", "Trình duyệt không cho chép. Bạn bôi đen chữ rồi chép nhé.")
            : ""}
      </span>
    </span>
  );
}

function CitationLine({ citation }: { citation: HarvardCitation }) {
  return (
    <p className="cite-line">
      {citation.parts.map((p, i) => (p.italic ? <em key={i}>{p.text}</em> : <span key={i}>{p.text}</span>))}
    </p>
  );
}

export function HarvardReference({ citation, check }: { citation: HarvardCitation; check: boolean }) {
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
      <CopyButton label={t("Copy reference", "Chép trích dẫn")} text={citationText(citation)} html={citationsHtml([citation])} />
      <p className="cite-intext">
        {t("In your text", "Trong bài viết")}: <strong>{citation.inText}</strong>
      </p>
      <CopyButton label={t("Copy in-text citation", "Chép trích dẫn trong bài")} text={citation.inText} />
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

export function HarvardList({ citations }: { citations: HarvardCitation[] }) {
  const t = useT();
  const list = referenceList(citations);
  if (list.length < 2) return null;
  const same = sameInText(list);
  return (
    <section className="box cite-all">
      <h3>{t("Your Harvard reference list", "Danh mục tài liệu tham khảo kiểu Harvard")}</h3>
      <p className="pc-detail">
        {t(
          `The ${list.length} references marked “Found”, in alphabetical order. Anything marked “Check this”, “Not found” or “Retracted” is left out.`,
          `Gồm ${list.length} nguồn được đánh dấu “Tìm thấy”, xếp theo thứ tự ABC. Nguồn “Cần xem lại”, “Không tìm thấy” hoặc “Đã bị rút lại” không có trong danh mục.`,
        )}
      </p>
      <div className="cite-list">
        {list.map((c) => (
          <CitationLine key={c.doi} citation={c} />
        ))}
      </div>
      <CopyButton
        label={t(`Copy all ${list.length} references`, `Chép cả ${list.length} trích dẫn`)}
        text={list.map(citationText).join("\n")}
        html={citationsHtml(list)}
      />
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
