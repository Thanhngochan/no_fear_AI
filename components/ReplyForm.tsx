"use client";
import { useActionState, useEffect, useState } from "react";
import { addReply, type FormState } from "@/app/forum/actions";
import { REPLY_MAX } from "@/lib/validation";

export function ReplyForm({ threadId, userName }: { threadId: number; userName: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(addReply, null);
  const [text, setText] = useState("");

  useEffect(() => {
    if (state?.ok) setText("");
  }, [state]);

  return (
    <form action={formAction} className="box">
      <input type="hidden" name="threadId" value={threadId} />
      <label htmlFor="reply" className="lbl">Reply as {userName}</label>
      <textarea id="reply" name="body" required minLength={2} maxLength={REPLY_MAX}
        value={text} onChange={(e) => setText(e.target.value)} placeholder="Share your thoughts." />
      <div className="row">
        <span className="meta">{text.trim().length} / {REPLY_MAX}</span>
        <button className="btn" disabled={pending || text.trim().length < 2}>
          {pending ? "Posting…" : "Post reply"}
        </button>
      </div>
      {state ? <p className={state.ok ? "okm" : "err"} role="status">{state.message}</p> : null}
    </form>
  );
}
