"use client";
// Form mở chủ đề mới. Thành công thì Server Action tự chuyển sang trang chủ đề.
import { useActionState, useEffect, useState } from "react";
import { createThread, type FormState } from "@/app/[locale]/forum/actions";
import { topicNames } from "@/lib/types";
import { useLocale } from "@/components/LocaleProvider";
import { translator } from "@/lib/i18n";
import { Turnstile } from "@/components/Turnstile";

export function ThreadForm() {
  const locale = useLocale();
  const t = translator(locale);
  const [state, formAction, pending] = useActionState<FormState, FormData>(createThread, null);
  const [body, setBody] = useState("");
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (state) setRound((r) => r + 1);
  }, [state]);

  return (
    <form action={formAction} className="box">
      <label htmlFor="title" className="lbl">{t("Title", "Tiêu đề")}</label>
      <input id="title" name="title" className="input" required minLength={5} maxLength={120}
        placeholder={t("What do you want to ask or share?", "Bạn muốn hỏi hay chia sẻ điều gì?")} />

      <label htmlFor="topic" className="lbl gap">{t("Topic", "Chủ đề")}</label>
      <select id="topic" name="topic" className="input" required defaultValue="">
        <option value="" disabled>{t("Choose a topic", "Chọn chủ đề")}</option>
        {Object.entries(topicNames(locale)).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>

      <label htmlFor="body" className="lbl gap">{t("Post", "Nội dung")}</label>
      <textarea id="body" name="body" className="tall" required minLength={10} maxLength={5000}
        value={body} onChange={(e) => setBody(e.target.value)}
        placeholder={t(
          "Add details. You can use **bold**, lists with - and ## headings.",
          "Viết rõ hơn ở đây. Có thể dùng **in đậm**, danh sách bắt đầu bằng - và tiêu đề ##.",
        )} />

      <Turnstile key={round} />
      <div className="row">
        <span className="meta">{body.trim().length} / 5000</span>
        <button className="btn" disabled={pending}>{pending ? t("Posting…", "Đang đăng…") : t("Post thread", "Đăng bài")}</button>
      </div>
      {state && !state.ok ? <p className="err" role="status">{state.message}</p> : null}
    </form>
  );
}
