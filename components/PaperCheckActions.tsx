"use client";
// Dưới mỗi kết quả Paper Check: hỏi "Có giúp ích không? 👍👎" và nút chia sẻ / copy link.
// Chỉ ghi loại kết quả (không ghi nội dung đã gõ) để biết kết quả nào hay làm người đọc chưa hài lòng.
import { useState } from "react";
import { recordPaperCheckAction } from "@/app/tools/paper-check/actions";
import type { PcOutcome } from "@/lib/paper-check/outcome";

export function PaperCheckActions({
  outcome,
  shareUrl,
  shareTitle,
  shareLabel = "Share this result",
  shareNote,
}: {
  outcome: PcOutcome;
  // Chưa có link (ví dụ link danh sách đang được tạo) thì không hiện nút chia sẻ
  shareUrl?: string;
  shareTitle?: string;
  shareLabel?: string;
  // Dòng nhỏ dưới nút, ví dụ báo rằng link chứa cả danh sách tài liệu
  shareNote?: string;
}) {
  const [vote, setVote] = useState<"helpful" | "not_helpful" | null>(null);
  const [shareMsg, setShareMsg] = useState("");

  function sendVote(v: "helpful" | "not_helpful") {
    if (vote) return;
    setVote(v);
    void recordPaperCheckAction({ event: v, ...outcome }).catch(() => {});
  }

  async function share() {
    if (!shareUrl) return;
    let shared = false;
    try {
      // Điện thoại: mở bảng chia sẻ của máy. Máy tính: copy link.
      if (typeof navigator.share === "function") {
        await navigator.share({ title: shareTitle, url: shareUrl });
        shared = true;
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setShareMsg("Link copied.");
        shared = true;
      }
    } catch (e) {
      // Người dùng đóng bảng chia sẻ: không báo lỗi
      if (!(e instanceof Error && e.name === "AbortError")) {
        setShareMsg("Could not copy. Copy the link from the address bar instead.");
      }
    }
    if (shared) void recordPaperCheckAction({ event: "share", ...outcome }).catch(() => {});
  }

  return (
    <div className="pc-actions">
      <div className="pc-vote" role="group" aria-label="Was this result helpful?">
        {vote ? (
          <p className="okm" role="status">
            {vote === "helpful"
              ? "Thanks for letting us know."
              : "Thanks. This helps us find where Paper Check needs to improve."}
          </p>
        ) : (
          <>
            <span>Was this result helpful?</span>
            <button type="button" className="chip sm" onClick={() => sendVote("helpful")}>
              <span aria-hidden="true">👍</span> Yes
            </button>
            <button type="button" className="chip sm" onClick={() => sendVote("not_helpful")}>
              <span aria-hidden="true">👎</span> No
            </button>
          </>
        )}
      </div>
      {shareUrl ? (
        <div className="pc-share">
          <button type="button" className="btn ghost" onClick={share}>
            {shareLabel}
          </button>
          {shareMsg ? (
            <span className="meta" role="status">
              {shareMsg}
            </span>
          ) : null}
          {shareNote ? <p className="meta pc-share-note">{shareNote}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
