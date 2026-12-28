"use client";
// Tóm tắt của bài tìm được, link bài gốc và câu nhắc tự kiểm tra. Trang không tự kết luận bài có nói đúng hay không.
import { useId, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import type { PaperAbstract as Abstract } from "@/lib/paper-check/abstract";
import { doiPath } from "@/lib/paper-check/doi";

// Danh sách có thể có 25 nguồn, nên lúc đầu chỉ hiện vài dòng
const PREVIEW = 300;

// compare: đứng cạnh câu người dùng viết, nên tiêu đề là "Tóm tắt của nguồn" thay cho câu hỏi
export function PaperAbstract({ doi, abstract, compare }: { doi: string; abstract?: Abstract; compare?: boolean }) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const full = abstract?.text.join(" ") ?? "";
  const long = full.length > PREVIEW + 80;
  return (
    <div className="abs">
      <h4>
        {compare
          ? t("The source's summary:", "Tóm tắt của nguồn:")
          : t("Does this paper really say what you cite it for?", "Bài này có thật sự nói điều bạn trích không?")}
      </h4>
      {abstract ? (
        <>
          <div className="abs-text" id={id}>
            {long && !open ? (
              <p>{full.slice(0, PREVIEW).replace(/\s+\S*$/, "")}…</p>
            ) : (
              abstract.text.map((p, i) => <p key={i}>{p}</p>)
            )}
            {long ? (
              <button type="button" className="abs-more" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
                {open ? t("Show less", "Thu gọn") : t("Show the full abstract", "Xem cả tóm tắt")}
              </button>
            ) : null}
          </div>
          <p className="pc-src">
            {abstract.credit}{" "}
            {t("It is only a summary, so read the paper before you cite it.", "Đây chỉ là bản rút gọn, nên bạn đọc bài gốc trước khi trích dẫn.")}
          </p>
        </>
      ) : (
        <p className="pc-detail">
          {t("We have no abstract to show for this paper. Read it at the source.", "Bài này không có tóm tắt để hiện ở đây. Bạn đọc ở trang gốc nhé.")}
        </p>
      )}
      <p className="pc-links">
        <a href={`https://doi.org/${doiPath(doi)}`} target="_blank" rel="noopener noreferrer nofollow">
          {t("Open the original paper", "Mở bài gốc")} ↗
        </a>
      </p>
    </div>
  );
}
