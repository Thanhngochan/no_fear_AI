"use client";
// "Bài này giúp bạn viết về gì": vài câu nguyên văn trong tóm tắt, thu gọn sẵn dưới nguồn tìm thấy.
// Tính trong trình duyệt từ tóm tắt đã có, không gửi gì đi. Bài đã bị rút lại không dùng phần này (xem Found trong CheckResults).
import { Component, useMemo, type ReactNode } from "react";
import { useT } from "@/components/LocaleProvider";
import type { PaperAbstract } from "@/lib/paper-check/abstract";
import { doiPath } from "@/lib/paper-check/doi";
import { writingHints, type HintKind } from "@/lib/paper-check/writing-hints";

type Props = { doi: string; abstract?: PaperAbstract };

// Phần này lỗi thì chỉ phần này biến mất, kết quả kiểm tra vẫn hiện
class HideOnError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const WritingHints = (props: Props) => (
  <HideOnError>
    <Hints {...props} />
  </HideOnError>
);

function Hints({ doi, abstract }: Props) {
  const t = useT();
  const hints = useMemo(() => (abstract ? writingHints(abstract.text) : []), [abstract]);
  // Có tóm tắt mà không câu nào khớp: không đoán, nên không hiện gì
  if (abstract && !hints.length) return null;
  const names: Record<HintKind, string> = {
    data: t("Numbers", "Số liệu"),
    cause: t("Cause", "Nguyên nhân"),
    linked: t("Linked to", "Có liên quan"),
    result: t("Result", "Kết quả"),
    benefit: t("Benefit", "Lợi ích"),
    risk: t("Risk", "Rủi ro"),
    limitation: t("Limitation", "Hạn chế"),
  };
  return (
    <details className="rc-more rc-hints">
      <summary>
        {t("What this paper can help you write about", "Bài này giúp bạn viết về gì")}
        {hints.length ? <span className="meta"> {hints.map((h) => names[h.kind]).join(" · ")}</span> : null}
      </summary>
      {hints.length ? (
        <>
          <dl>
            {hints.map((h) => (
              <div key={h.kind}>
                <dt>{names[h.kind]}</dt>
                <dd>
                  <blockquote lang="en">{h.sentence}</blockquote>
                </dd>
              </div>
            ))}
          </dl>
          <p className="pc-src">
            {t("Suggestions taken from the abstract. Read the original paper before you cite it.", "Gợi ý lấy từ tóm tắt. Hãy đọc bài gốc trước khi trích dẫn.")}
          </p>
        </>
      ) : (
        <p className="pc-detail">
          {t("We have no abstract to show for this paper, so there is nothing to suggest.", "Bài này không có tóm tắt nên chưa có gợi ý.")}{" "}
          <a href={`https://doi.org/${doiPath(doi)}`} target="_blank" rel="noopener noreferrer nofollow">
            {t("Open the original paper", "Mở bài gốc")} ↗
          </a>
        </p>
      )}
    </details>
  );
}
