"use client";
// Dòng trích dẫn (có chữ nghiêng) và nút chép, dùng chung cho mọi kiểu trích dẫn.
import { useEffect, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import type { CitePart } from "@/lib/paper-check/cite-parts";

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

export function CopyButton({
  label,
  text,
  html,
  copied,
  onCopied,
}: {
  label: string;
  text: string;
  html?: string;
  copied?: string; // câu báo riêng sau khi chép; có thông tin cần đọc nên không tự ẩn
  onCopied?: () => void; // chỉ gọi khi chép được, dùng để đếm lượt copy
}) {
  const t = useT();
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");

  useEffect(() => {
    if (state !== "copied" || copied) return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state, copied]);

  async function copy() {
    const ok = await copyText(text, html);
    setState(ok ? "copied" : "blocked");
    if (ok) onCopied?.();
  }

  return (
    <span className="cite-copy">
      <button type="button" className="chip sm" onClick={copy}>
        {label}
      </button>
      <span className="meta" role="status">
        {state === "copied"
          ? (copied ?? t("Copied.", "Đã sao chép."))
          : state === "blocked"
            ? t("Your browser blocked copying. Select the text and copy it.", "Trình duyệt không cho sao chép. Bạn bôi đen chữ rồi sao chép nhé.")
            : ""}
      </span>
    </span>
  );
}

export function CitationLine({ citation }: { citation: { parts: CitePart[] } }) {
  return (
    <p className="cite-line">
      {citation.parts.map((p, i) => (p.italic ? <em key={i}>{p.text}</em> : <span key={i}>{p.text}</span>))}
    </p>
  );
}
