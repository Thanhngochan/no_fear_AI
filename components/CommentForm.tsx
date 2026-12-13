"use client";
// Form bình luận (chạy trong trình duyệt). Kiểm tra ở đây chỉ để báo lỗi nhanh
// cho người dùng; kiểm tra THẬT nằm ở Server Action + database.
import { useActionState, useRef, useEffect, useState } from "react";
import { addComment, type FormState } from "@/app/posts/[slug]/actions";
import { COMMENT_MAX } from "@/lib/validation";

export function CommentForm({ postId, slug, userName }: { postId: string; slug: string; userName: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(addComment, null);
  const [text, setText] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // Gửi thành công thì xoá nội dung ô nhập
  useEffect(() => {
    if (state?.ok) setText("");
  }, [state]);

  const length = text.trim().length;

  return (
    <form ref={formRef} action={formAction} className="box">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="body" className="lbl">
        Comment as {userName}
      </label>
      <textarea
        id="body"
        name="body"
        required
        minLength={2}
        maxLength={COMMENT_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Share your thoughts."
      />
      {/* Giai đoạn sau: đặt widget Cloudflare Turnstile ở đây.
          Nó tự thêm ô ẩn "cf-turnstile-response" vào form. */}
      <div className="row">
        <span className="meta">
          {length} / {COMMENT_MAX}
        </span>
        <button className="btn" disabled={pending || length < 2}>
          {pending ? "Posting…" : "Post comment"}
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
