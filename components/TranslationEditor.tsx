"use client";
// Ô nhập bản tiếng Việt của một bài, nằm dưới trình soạn bài trong /admin/posts/<id>.
// Chủ đề, tag, nguồn và ngày dùng chung với bản tiếng Anh nên không phải nhập lại.
import { useActionState, useState } from "react";
import { saveTranslation, type FormState } from "@/app/[locale]/admin/actions";
import { Markdown } from "@/components/Markdown";

type Input = { title: string; excerpt: string; body: string; published: boolean };

export function TranslationEditor({ postId, slug, value }: { postId: string; slug: string; value: Input | null }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveTranslation, null);
  const [title, setTitle] = useState(value?.title ?? "");
  const [excerpt, setExcerpt] = useState(value?.excerpt ?? "");
  const [body, setBody] = useState(value?.body ?? "");
  const [published, setPublished] = useState(value?.published ?? false);
  const [preview, setPreview] = useState(false);

  return (
    <form action={formAction} className="box" lang="vi">
      <h2>Vietnamese version</h2>
      <p className="meta">
        Shown at /vi/posts/{slug}. Topic, tags, sources and dates come from the English post. Without a published
        Vietnamese version, readers see the English one with a short note.
      </p>
      <input type="hidden" name="postId" value={postId} />

      <label htmlFor="vi-title" className="lbl gap">Title</label>
      <input id="vi-title" name="title" className="input" required maxLength={200} value={title}
        onChange={(e) => setTitle(e.target.value)} />

      <label htmlFor="vi-excerpt" className="lbl gap">Excerpt</label>
      <textarea id="vi-excerpt" name="excerpt" className="short" maxLength={400} value={excerpt}
        onChange={(e) => setExcerpt(e.target.value)} />

      <div className="row">
        <label htmlFor="vi-body" className="lbl">Post (Markdown)</label>
        <button type="button" className="btn ghost" onClick={() => setPreview(!preview)}>
          {preview ? "Back to writing" : "Preview"}
        </button>
      </div>
      {preview ? (
        <div className="box preview"><Markdown locale="vi">{body || "_Nothing yet._"}</Markdown></div>
      ) : null}
      <textarea id="vi-body" name="body" required className="tall" hidden={preview} value={body}
        onChange={(e) => setBody(e.target.value)} />

      <label className="check">
        <input type="checkbox" name="published" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Published (visible to everyone)
      </label>
      <div className="row">
        <span className="meta">{body.trim().split(/\s+/).filter(Boolean).length} words</span>
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save Vietnamese version"}</button>
      </div>
      {state ? <p className={state.ok ? "okm" : "err"} role="status">{state.message}</p> : null}
    </form>
  );
}
