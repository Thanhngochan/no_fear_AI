"use client";
// Form bình luận (chạy trong trình duyệt). Kiểm tra ở đây chỉ để báo lỗi nhanh
// cho người dùng; kiểm tra THẬT nằm ở Server Action + database.
import { useActionState, useRef, useEffect, useState } from "react";
import { addComment, type FormState } from "@/app/[locale]/posts/[slug]/actions";
import { COMMENT_MAX } from "@/lib/validation";
import { useT } from "@/components/LocaleProvider";
import { Turnstile } from "@/components/Turnstile";

export function CommentForm({ postId, slug, userName }: { postId: string; slug: string; userName: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<FormState, FormData>(addComment, null);
  const [text, setText] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [round, setRound] = useState(0);

  // Gửi thành công thì xoá nội dung ô nhập
  // Sau mỗi lần gửi: xoá ô nhập nếu thành công, và làm mới ô chống bot
  useEffect(() => {
    if (!state) return;
    if (state.ok) setText("");
    setRound((r) => r + 1);
  }, [state]);

  const length = text.trim().length;

  return (
    <form ref={formRef} action={formAction} className="box">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="body" className="lbl">
        {t("Comment as", "Bình luận với tên")} {userName}
      </label>
      <textarea
        id="body"
        name="body"
        required
        minLength={2}
        maxLength={COMMENT_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("Share your thoughts.", "Chia sẻ suy nghĩ của bạn.")}
      />
      <Turnstile key={round} />
      <div className="row">
        <span className="meta">
          {length} / {COMMENT_MAX}
        </span>
        <button className="btn" disabled={pending || length < 2}>
          {pending ? t("Posting…", "Đang gửi…") : t("Post comment", "Gửi bình luận")}
        </button>
      </div>
      {state ? (
        <p className={state.ok ? "okm" : "err"} role="status">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
