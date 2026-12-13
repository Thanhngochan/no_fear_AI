"use client";
// Form mở chủ đề mới. Thành công thì Server Action tự chuyển sang trang chủ đề.
import { useActionState, useEffect, useState } from "react";
import { createThread, type FormState } from "@/app/forum/actions";
import { TOPICS } from "@/lib/types";
import { Turnstile } from "@/components/Turnstile";

export function ThreadForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createThread, null);
  const [body, setBody] = useState("");
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (state) setRound((r) => r + 1);
  }, [state]);

  return (
    <form action={formAction} className="box">
      <label htmlFor="title" className="lbl">Title</label>
      <input id="title" name="title" className="input" required minLength={5} maxLength={120}
        placeholder="What do you want to ask or share?" />

      <label htmlFor="topic" className="lbl gap">Topic</label>
      <select id="topic" name="topic" className="input" required defaultValue="">
        <option value="" disabled>Choose a topic</option>
        {Object.entries(TOPICS).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>

      <label htmlFor="body" className="lbl gap">Post</label>
      <textarea id="body" name="body" className="tall" required minLength={10} maxLength={5000}
        value={body} onChange={(e) => setBody(e.target.value)}
        placeholder="Add details. You can use **bold**, lists with - and ## headings." />

      <Turnstile key={round} />
      <div className="row">
        <span className="meta">{body.trim().length} / 5000</span>
        <button className="btn" disabled={pending}>{pending ? "Posting…" : "Post thread"}</button>
      </div>
      {state && !state.ok ? <p className="err" role="status">{state.message}</p> : null}
    </form>
  );
}
