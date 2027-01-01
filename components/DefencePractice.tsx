"use client";
// Tập trả lời hội đồng. Câu trả lời chỉ nằm trong thẻ đang mở, không gửi đi và không lưu, nên có nút chép ra ngoài.
import { useEffect, useState } from "react";
import { countThesisUse } from "@/lib/thesis/use-count";
import { answersAsText, EMPTY, KINDS, missingParts, questionsFor, type Answer, type Kind } from "@/lib/thesis/questions";

const PARTS: [keyof Answer, string, string][] = [
  ["point", "Ý chính, trong một câu", "Em chọn đề tài này vì…"],
  ["proof", "Bằng chứng trong bài", "Bảng 2.3, trang 41: 62% người được hỏi…"],
  ["limit", "Giới hạn", "Kết quả này chỉ đúng với…"],
];

export function DefencePractice() {
  const [kind, setKind] = useState<Kind>("survey");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const questions = questionsFor(kind);
  const text = answersAsText(questions, answers);
  const done = questions.filter((q) => missingParts(answers[q.id] ?? EMPTY)?.length === 0).length;
  const unsaved = text !== "" && copied !== "yes";

  // Đếm ẩn danh: hôm nay trình duyệt này đã viết đủ ba phần cho ít nhất một câu
  useEffect(() => {
    if (done > 0) countThesisUse("answer");
  }, [done]);

  // Nhắc trước khi đóng thẻ, vì câu trả lời không được lưu ở đâu
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return (
    <>
      <p>
        Câu trả lời dễ nghe thường có ba phần: nói ý chính trước, chỉ ra bằng chứng nằm ở đâu trong bài, rồi tự nói giới hạn.
        Viết nháp ở đây, sau đó đọc to lên và bấm giờ, mỗi câu khoảng một phút.
      </p>
      <p className="lbl" id="th-kind">Bài của bạn thuộc loại nào?</p>
      <div className="row start" role="group" aria-labelledby="th-kind">
        {KINDS.map((k) => (
          <button key={k.id} type="button" className={`chip sm${k.id === kind ? " on" : ""}`} aria-pressed={k.id === kind} onClick={() => setKind(k.id)}>
            {k.name}
          </button>
        ))}
      </div>
      <div className="rc-results">
        {questions.map((q) => {
          const a = answers[q.id] ?? EMPTY;
          const missing = missingParts(a);
          return (
            <details key={q.id} className="rc-found">
              <summary>
                {q.ask}
                {missing?.length === 0 ? <span className="th-done"> ✓ đủ ba phần</span> : null}
              </summary>
              <p className="pc-detail">{q.hint}</p>
              {PARTS.map(([part, label, example]) => (
                <label key={part} className="lbl gap">
                  {label}
                  <textarea
                    className="input"
                    rows={2}
                    value={a[part]}
                    placeholder={example}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCopied("");
                      setAnswers((old) => ({ ...old, [q.id]: { ...(old[q.id] ?? EMPTY), [part]: value } }));
                    }}
                  />
                </label>
              ))}
              {missing?.length ? (
                <ul className="th-spots">
                  {missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              ) : null}
            </details>
          );
        })}
        <section className="box guard">
          <h3 className="cm-title">Khi bị hỏi về phông chữ hay lỗi trình bày</h3>
          <p>Nhận lỗi ngắn gọn rồi xin quay lại nội dung. Bạn có thể nói:</p>
          <blockquote>
            Dạ em cảm ơn thầy cô, em đã ghi lại lỗi ở trang này và sẽ sửa trong bản nộp lưu. Em xin phép trình bày tiếp kết quả chính,
            vì phần này trả lời câu hỏi nghiên cứu của em ạ.
          </blockquote>
        </section>
        <div className="row">
          <span className="meta">
            {done}/{questions.length} câu đủ ba phần. Câu trả lời chỉ nằm trên máy bạn và mất khi đóng trang, nên nhớ chép ra.
          </span>
          <button
            type="button"
            className="btn"
            disabled={!text}
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied("yes"), () => setCopied("no"))}
          >
            {copied === "yes" ? "Đã chép" : "Chép câu trả lời"}
          </button>
        </div>
        {copied === "no" ? <p className="err" role="status">Trình duyệt không cho chép. Bạn bôi đen từng ô rồi chép giúp mình nhé.</p> : null}
      </div>
    </>
  );
}
