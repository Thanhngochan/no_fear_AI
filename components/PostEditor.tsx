"use client";
// Trình soạn bài cho admin: viết Markdown, bấm "Preview" để xem trước.
import { useActionState, useState } from "react";
import { savePost, type FormState } from "@/app/[locale]/admin/actions";
import { CATEGORIES, type Source } from "@/lib/types";
import { Markdown } from "@/components/Markdown";

type PostInput = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[] | null;
  sources: Source[] | null;
  published: boolean;
};

// Danh sách nguồn -> nội dung ô "Sources": mỗi dòng "Tên | link"
function sourcesToText(sources: Source[] | null | undefined) {
  return (sources ?? []).map((s) => `${s.title} | ${s.url}`).join("\n");
}

// Tự tạo slug từ tiêu đề: "How to check an AI answer" -> "how-to-check-an-ai-answer"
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

      <label htmlFor="category" className="lbl gap">Topic</label>
      <select id="category" name="category" className="input" required defaultValue={post?.category ?? ""}>
        <option value="" disabled>Choose</option>
        {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>

      <label htmlFor="tags" className="lbl gap">Tags (comma separated, max 8)</label>
      <input id="tags" name="tags" className="input" maxLength={400} defaultValue={post?.tags?.join(", ") ?? ""}
        placeholder="chatgpt, fact-checking" />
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

      <label htmlFor="sources" className="lbl gap">Sources (one per line, required to publish)</label>
      <textarea id="sources" name="sources" className="short" maxLength={12000} defaultValue={sourcesToText(post?.sources)}
        placeholder={"NIST AI 600-1: Generative AI Profile (2024) | https://doi.org/10.6028/NIST.AI.600-1"} />
      <p className="meta">Format: Title | https://link. Prefer the original source (the study, the official page) over a news story about it.</p>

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
