"use client";
// Dưới mỗi kết quả Paper Check: hỏi "Có giúp ích không? 👍👎" và nút chia sẻ / copy link.
// Chỉ ghi loại kết quả (không ghi nội dung đã gõ) để biết kết quả nào hay làm người đọc chưa hài lòng.
import { useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { ShareButton } from "@/components/ShareButton";
import { recordPaperCheckAction } from "@/app/[locale]/tools/paper-check/actions";
import type { PcOutcome } from "@/lib/paper-check/outcome";

export function HelpfulVote({ outcome }: { outcome: PcOutcome }) {
  const t = useT();
  const [vote, setVote] = useState<"helpful" | "not_helpful" | null>(null);

  function sendVote(v: "helpful" | "not_helpful") {
    if (vote) return;
    setVote(v);
    void recordPaperCheckAction({ event: v, ...outcome }).catch(() => {});
  }

  return (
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
  );
}

export function PaperCheckActions({
  outcome,
  shareUrl,
  shareTitle,
  shareLabel,
  shareNote,
  showVote = true,
}: {
  outcome: PcOutcome;
  // Chưa có link (ví dụ link danh sách đang được tạo) thì không hiện nút chia sẻ
  shareUrl?: string;
  shareTitle?: string;
  shareLabel?: string;
  // Dòng nhỏ dưới nút, ví dụ báo rằng link chứa cả danh sách tài liệu
  shareNote?: string;
  // Reference Check đã hỏi ở ngay dưới kết luận nên không hỏi lại ở đây
  showVote?: boolean;
}) {
  const t = useT();
  if (!showVote && !shareUrl) return null;

  return (
    <div className="pc-actions">
      {showVote ? <HelpfulVote outcome={outcome} /> : null}
      {shareUrl ? (
        <ShareButton
          url={shareUrl}
          title={shareTitle}
          label={shareLabel ?? t("Share this result", "Chia sẻ kết quả này")}
          note={shareNote}
          onShared={() => void recordPaperCheckAction({ event: "share", ...outcome }).catch(() => {})}
        />
      ) : null}
    </div>
  );
}
