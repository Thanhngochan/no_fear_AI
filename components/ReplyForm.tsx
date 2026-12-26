"use client";
import { useActionState, useEffect, useState } from "react";
import { addReply, type FormState } from "@/app/[locale]/forum/actions";
import { REPLY_MAX } from "@/lib/validation";
import { useT } from "@/components/LocaleProvider";
import { Turnstile } from "@/components/Turnstile";

export function ReplyForm({ threadId, userName }: { threadId: number; userName: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<FormState, FormData>(addReply, null);
  const [text, setText] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!state) return;
    if (state.ok) setText("");
    setRound((r) => r + 1);
  }, [state]);

  return (
    <form action={formAction} className="box">
      <input type="hidden" name="threadId" value={threadId} />
      <label htmlFor="reply" className="lbl">{t("Reply as", "Trả lời với tên")} {userName}</label>
      <textarea id="reply" name="body" required minLength={2} maxLength={REPLY_MAX}
        value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Share your thoughts.", "Chia sẻ suy nghĩ của bạn.")} />
      <Turnstile key={round} />
      <div className="row">
        <span className="meta">{text.trim().length} / {REPLY_MAX}</span>
        <button className="btn" disabled={pending || text.trim().length < 2}>
          {pending ? t("Posting…", "Đang gửi…") : t("Post reply", "Gửi trả lời")}
        </button>
      </div>
      {state ? <p className={state.ok ? "okm" : "err"} role="status">{state.message}</p> : null}
    </form>
  );
}
