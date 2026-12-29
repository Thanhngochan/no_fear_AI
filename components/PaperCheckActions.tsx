"use client";
// Dưới mỗi kết quả Paper Check: hỏi "Có giúp ích không? 👍👎" và nút chia sẻ / copy link.
// Chỉ ghi loại kết quả (không ghi nội dung đã gõ) để biết kết quả nào hay làm người đọc chưa hài lòng.
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { recordPaperCheckAction } from "@/app/[locale]/tools/paper-check/actions";
import type { PcOutcome } from "@/lib/paper-check/outcome";

export function PaperCheckActions({
  outcome,
  shareUrl,
  shareTitle,
  shareLabel,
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
  const t = useT();
  const [vote, setVote] = useState<"helpful" | "not_helpful" | null>(null);
  const [shareMsg, setShareMsg] = useState("");
  // Trình duyệt không cho copy: hiện link trong ô chữ để người dùng tự copy
  const [showLink, setShowLink] = useState(false);
  const linkBox = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showLink) linkBox.current?.select();
  }, [showLink]);

  // Có link mới (ví dụ kiểm tra danh sách khác) thì ẩn ô link cũ
  useEffect(() => {
    setShowLink(false);
    setShareMsg("");
  }, [shareUrl]);

  function sendVote(v: "helpful" | "not_helpful") {
    if (vote) return;
    setVote(v);
    void recordPaperCheckAction({ event: v, ...outcome }).catch(() => {});
  }

  async function copy(url: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  }

  async function share() {
    if (!shareUrl) return;
    let shared = false;
    // Điện thoại: mở bảng chia sẻ của máy. Máy tính (hoặc khi bảng chia sẻ lỗi): copy link.
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl });
        shared = true;
      } catch (e) {
        // Người dùng tự đóng bảng chia sẻ: không làm gì thêm
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    if (!shared) {
      if (await copy(shareUrl)) {
        setShareMsg(t("Link copied.", "Đã sao chép link."));
        setShowLink(false);
        shared = true;
      } else {
        setShareMsg(t("Your browser blocked copying. Copy the link below:", "Trình duyệt không cho sao chép. Bạn sao chép link bên dưới nhé:"));
        setShowLink(true);
      }
    }
    if (shared) void recordPaperCheckAction({ event: "share", ...outcome }).catch(() => {});
  }

  return (
    <div className="pc-actions">
      <div className="pc-vote" role="group" aria-label={t("Was this result helpful?", "Kết quả này có giúp ích không?")}>
        {vote ? (
          <p className="okm" role="status">
            {vote === "helpful"
              ? t("Thanks for letting us know.", "Cảm ơn bạn đã cho biết.")
              : t(
                  "Thanks. This helps us find where Paper Check needs to improve.",
                  "Cảm ơn bạn. Nhờ vậy mình biết công cụ cần sửa ở đâu.",
                )}
          </p>
        ) : (
          <>
            <span>{t("Was this result helpful?", "Kết quả này có giúp ích không?")}</span>
            <button type="button" className="chip sm" onClick={() => sendVote("helpful")}>
              <span aria-hidden="true">👍</span> {t("Yes", "Có")}
            </button>
            <button type="button" className="chip sm" onClick={() => sendVote("not_helpful")}>
              <span aria-hidden="true">👎</span> {t("No", "Không")}
            </button>
          </>
        )}
      </div>
      {shareUrl ? (
        <div className="pc-share">
          <button type="button" className="btn ghost" onClick={share}>
            {shareLabel ?? t("Share this result", "Chia sẻ kết quả này")}
          </button>
          {shareMsg ? (
            <span className="meta" role="status">
              {shareMsg}
            </span>
          ) : null}
          {showLink ? (
            <input
              ref={linkBox}
              className="input pc-share-link"
              type="text"
              readOnly
              value={shareUrl}
              aria-label={t("Link to share", "Link để chia sẻ")}
              onFocus={(e) => e.currentTarget.select()}
            />
          ) : null}
          {shareNote ? <p className="meta pc-share-note">{shareNote}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
