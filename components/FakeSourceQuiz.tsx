"use client";
// Trò đố ở /quiz: chọn nguồn bịa trong ba nguồn, xem đáp án, cuối cùng khoe điểm.
// Chạy hết trong trình duyệt, không gửi hay lưu câu trả lời.
import { useEffect, useRef, useState } from "react";
import Link from "@/components/SiteLink";
import { useLocale } from "@/components/LocaleProvider";
import { ShareButton } from "@/components/ShareButton";
import { localePath, translator } from "@/lib/i18n";
import { QUIZ, scoreGrid } from "@/lib/quiz";

export function FakeSourceQuiz({ siteUrl }: { siteUrl: string }) {
  const locale = useLocale();
  const t = translator(locale);
  const [results, setResults] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Sang câu mới thì đưa con trỏ về tiêu đề, để điện thoại cuộn lên và trình đọc màn hình đọc câu mới
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [round]);

  const total = QUIZ.length;
  const score = results.filter(Boolean).length;

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    setResults([...results, !QUIZ[round][i].doi]);
  }

  function go(next: number) {
    moved.current = true;
    setPicked(null);
    if (next === 0) setResults([]);
    setRound(next);
  }

  if (round === total) {
    const grid = scoreGrid(results);
    return (
      <section className="box quiz-end">
        <h2 ref={heading} tabIndex={-1}>
          {t(`You spotted ${score} of ${total}`, `Bạn đoán đúng ${score}/${total}`)}
        </h2>
        <p className="quiz-grid" aria-hidden="true">
          {grid}
        </p>
        <p>
          {t(
            "A title alone won't tell you. A chatbot's made-up source can look just as normal.",
            "Chỉ nhìn tên thì khó biết. Nguồn do chatbot bịa ra cũng có thể trông bình thường như vậy.",
          )}
        </p>
        <ShareButton
          url={`${siteUrl}${localePath(locale, "/quiz")}`}
          title={t("Which source did I make up?", "Nguồn nào mình bịa?")}
          text={t(
            `Which source is made up? I got ${score}/${total} ${grid} Your turn:`,
            `Nguồn nào bịa? Mình đoán đúng ${score}/${total} ${grid} Tới bạn nè:`,
          )}
          label={t("Challenge a friend", "Thách bạn mình")}
        />
        <div className="quiz-row">
          <Link className="btn" href="/tools/reference-check">
            {t("Check my own sources", "Kiểm tra nguồn của mình")}
          </Link>
          <button type="button" className="chip" onClick={() => go(0)}>
            {t("Play again", "Chơi lại")}
          </button>
        </div>
      </section>
    );
  }

  const answered = picked !== null;
  const right = answered && !QUIZ[round][picked].doi;
  return (
    <section>
      <h2 ref={heading} tabIndex={-1} className="quiz-step">
        {t(`Question ${round + 1} of ${total}`, `Câu ${round + 1}/${total}`)}
      </h2>
      <ol className="quiz-list">
        {QUIZ[round].map((s, i) => {
          const fake = !s.doi;
          return (
            <li key={s.title}>
              <button
                type="button"
                className={`quiz-card${answered ? (fake ? " fake" : " real") : ""}`}
                aria-pressed={picked === i}
                disabled={answered}
                onClick={() => pick(i)}
              >
                <strong lang="en">{s.title}</strong>
                <span className="meta" lang="en">
                  {s.by}. {s.journal}
                </span>
                {answered ? (
                  <span className="quiz-answer">
                    <b>{fake ? t("Made up", "Mình bịa") : t("Real", "Có thật")}</b>
                    {picked === i ? t(" (your pick)", " (bạn chọn)") : ""}
                    {s.note ? `. ${t(s.note.en, s.note.vi)}` : ""}
                  </span>
                ) : null}
              </button>
              {answered && s.doi ? (
                <a className="quiz-doi" href={`https://doi.org/${s.doi}`} target="_blank" rel="noopener noreferrer">
                  {t("Open the paper", "Mở bài này")}
                  <span className="sr-only">: {s.title}</span>
                </a>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="quiz-row" role="status">
        {answered ? (
          <>
            <strong>{right ? t("You got it!", "Đúng rồi!") : t("Not that one, it's real.", "Hụt rồi, bài đó có thật.")}</strong>
            <button type="button" className="btn" onClick={() => go(round + 1)}>
              {round + 1 === total ? t("See my score", "Xem điểm") : t("Next", "Câu tiếp")}
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}
