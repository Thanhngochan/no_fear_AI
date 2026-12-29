"use client";
// Không chắc danh sách nguồn bắt đầu từ dòng nào: hiện phần đoán được, để người dùng chọn. Chưa có gì được gửi đi.
import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { toLines } from "@/lib/paper-check/citations";
import { isProse } from "@/lib/paper-check/only-references";
import { pickSendable, splitEssay, type SplitEssay } from "@/lib/paper-check/split-essay";

export function StartPicker({
  text,
  guess,
  onCheck,
}: {
  text: string;
  guess: number | null;
  onCheck: (split: SplitEssay, allowed: Set<number>) => void;
}) {
  const t = useT();
  const [start, setStart] = useState(guess);
  const box = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => toLines(text).flatMap((l, i) => (l.trim() ? [{ i, text: l.trim() }] : [])), [text]);
  const split = useMemo(() => (start === null ? null : splitEssay(text, start)), [text, start]);
  const { send, held } = pickSendable(split?.references ?? []);
  // Dòng không giống câu văn, nhưng thiếu tác giả hoặc năm nên bộ lọc giữ lại: người dùng vẫn có thể cho gửi
  const odd = send.length ? [] : held.filter((i) => !isProse(split!.references[i]));
  const n = send.length || odd.length;

  // Cuộn tới dòng đoán được, chỉ trong khung này, không kéo cả trang
  useEffect(() => {
    const row = box.current?.querySelector<HTMLElement>("[data-start]");
    if (row && box.current) box.current.scrollTop = row.offsetTop - 60;
  }, []);

  return (
    <section className="box sp" aria-labelledby="sp-h">
      <h2 className="cm-title" id="sp-h">
        {t("Where does your reference list start?", "Danh mục tài liệu tham khảo bắt đầu từ dòng nào?")}
      </h2>
      <p>
        {guess === null
          ? t(
              "We could not find a reference list, so nothing has been sent. Pick its first line below, or add a “References” heading above it and check again.",
              "Web không thấy danh mục tài liệu tham khảo nên chưa gửi gì. Bạn chọn dòng đầu tiên của danh mục ở dưới, hoặc thêm tiêu đề “Tài liệu tham khảo” phía trên danh mục rồi kiểm tra lại.",
            )
          : t(
              "We are not sure, so nothing has been sent. This is our best guess. Pick another line if it is wrong.",
              "Web chưa chắc nên chưa gửi gì. Đây là dòng web đoán. Nếu chưa đúng, bạn chọn dòng khác.",
            )}
      </p>
      <div className="sp-lines" ref={box} role="radiogroup" aria-labelledby="sp-h">
        {lines.map((l) => (
          <label key={l.i} className={start !== null && l.i >= start ? "on" : undefined} data-start={l.i === guess ? "" : undefined}>
            <input type="radio" name="list-start" checked={l.i === start} onChange={() => setStart(l.i)} />
            <span>{l.text.length > 140 ? `${l.text.slice(0, 140)}…` : l.text}</span>
          </label>
        ))}
      </div>
      {split && !n ? (
        <p className="err" role="status">
          {t("No line from here on looks like a source.", "Từ dòng này trở xuống không có dòng nào giống một nguồn.")}
        </p>
      ) : null}
      {odd.length ? (
        <p className="meta" role="status">
          {t(
            "These lines have no clear author or year, so the results may be less reliable.",
            "Các dòng này không rõ tác giả hoặc năm, nên kết quả có thể kém chắc chắn hơn.",
          )}
        </p>
      ) : null}
      <button type="button" className="btn" disabled={!split || !n} onClick={() => onCheck(split!, new Set(odd))}>
        {n
          ? t(`The list starts here: check ${n} ${n === 1 ? "source" : "sources"}`, `Danh mục bắt đầu từ đây: kiểm tra ${n} nguồn`)
          : t("The list starts here", "Danh mục bắt đầu từ đây")}
      </button>
    </section>
  );
}
