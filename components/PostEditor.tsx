"use client";
// Trình soạn bài cho admin: viết Markdown, bấm "Preview" để xem trước.
import { useActionState, useState } from "react";
import { savePost, type FormState } from "@/app/admin/actions";
import { CATEGORIES } from "@/lib/types";
import { Markdown } from "@/components/Markdown";

type PostInput = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[] | null;
  rating: number | null;
  published: boolean;
};

// Tự tạo slug từ tiêu đề: "Atomic Habits review" -> "atomic-habits-review"
function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function PostEditor({ post }: { post?: PostInput }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(savePost, null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [body, setBody] = useState(post?.body ?? "");
  const [preview, setPreview] = useState(false);

  return (
    <form action={formAction} className="box">
      <input type="hidden" name="id" value={post?.id ?? ""} />

      <label htmlFor="title" className="lbl">Title</label>
      <input id="title" name="title" className="input" required maxLength={140} value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }} />

      <label htmlFor="slug" className="lbl gap">Slug (web address)</label>
      <input id="slug" name="slug" className="input" required maxLength={80} value={slug}
        onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} />
      <p className="meta">Address: /posts/{slug || "..."}</p>

      <div className="cols">
        <div>
          <label htmlFor="category" className="lbl gap">Topic</label>
          <select id="category" name="category" className="input" required defaultValue={post?.category ?? ""}>
            <option value="" disabled>Choose</option>
            {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="rating" className="lbl gap">Rating (optional)</label>
          <select id="rating" name="rating" className="input" defaultValue={post?.rating?.toString() ?? ""}>
            <option value="">No rating</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
          </select>
        </div>
      </div>

      <label htmlFor="tags" className="lbl gap">Tags (comma separated, max 8)</label>
      <input id="tags" name="tags" className="input" maxLength={400} defaultValue={post?.tags?.join(", ") ?? ""}
        placeholder="machine-learning, study-tools" />
      <p className="meta">Saved in lowercase with dashes: &quot;Machine Learning&quot; becomes machine-learning.</p>

      <label htmlFor="excerpt" className="lbl gap">Excerpt (shown on the post card)</label>
      <textarea id="excerpt" name="excerpt" maxLength={300} defaultValue={post?.excerpt ?? ""} className="short" />

      <div className="row">
        <label htmlFor="body" className="lbl">Post (Markdown)</label>
        <button type="button" className="btn ghost" onClick={() => setPreview(!preview)}>
          {preview ? "Back to writing" : "Preview"}
        </button>
      </div>
      {preview ? (
        <div className="box preview"><Markdown>{body || "_Nothing yet._"}</Markdown></div>
      ) : null}
      <textarea id="body" name="body" required className="tall" hidden={preview} value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={"Use ## for headings, - for lists, **bold**, > for quotes."} />

      <label className="check">
        <input type="checkbox" name="published" defaultChecked={post?.published ?? false} />
        Published (visible to everyone)
      </label>

      <div className="row">
        <span className="meta">{body.trim().split(/\s+/).filter(Boolean).length} words</span>
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
      {state ? <p className={state.ok ? "okm" : "err"} role="status">{state.message}</p> : null}
    </form>
  );
}
