"use client";
// Form thêm / sửa một tài liệu trong Thư viện (chỉ admin)
import { useActionState, useState } from "react";
import { saveLibraryItem, type FormState } from "@/app/[locale]/admin/actions";
import { CATEGORIES, LIBRARY_KIND_LABELS } from "@/lib/types";
import { Markdown } from "@/components/Markdown";

export type LibraryItemInput = {
  id: number;
  kind: string;
  title: string;
  authors: string;
  year: number | null;
  url: string | null;
  category: string | null;
  tags: string[] | null;
  summary: string;
  commentary: string;
  published: boolean;
};

export function LibraryEditor({ item }: { item?: LibraryItemInput }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveLibraryItem, null);
  const [summary, setSummary] = useState(item?.summary ?? "");
  const [commentary, setCommentary] = useState(item?.commentary ?? "");
  const [preview, setPreview] = useState(false);

  return (
    <form action={formAction} className="box">
      <input type="hidden" name="id" value={item?.id ?? ""} />

      <div className="cols">
        <div>
          <label htmlFor="kind" className="lbl gap">Type</label>
          <select id="kind" name="kind" className="input" required defaultValue={item?.kind ?? ""}>
            <option value="" disabled>Choose</option>
            {Object.entries(LIBRARY_KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="category" className="lbl gap">Topic (optional)</label>
          <select id="category" name="category" className="input" defaultValue={item?.category ?? ""}>
            <option value="">No topic</option>
            {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      <label htmlFor="title" className="lbl gap">Title</label>
      <input id="title" name="title" className="input" required maxLength={200} defaultValue={item?.title ?? ""} />

      <div className="cols">
        <div>
          <label htmlFor="authors" className="lbl gap">Authors</label>
          <input id="authors" name="authors" className="input" maxLength={200} defaultValue={item?.authors ?? ""}
            placeholder="Ashish Vaswani, Noam Shazeer, ..." />
        </div>
        <div>
          <label htmlFor="year" className="lbl gap">Year</label>
          <input id="year" name="year" className="input" inputMode="numeric" maxLength={4}
            defaultValue={item?.year?.toString() ?? ""} />
        </div>
      </div>

      <label htmlFor="url" className="lbl gap">Link (paper page, PDF, publisher or library page)</label>
      <input id="url" name="url" type="url" className="input" maxLength={500} defaultValue={item?.url ?? ""}
        placeholder="https://arxiv.org/abs/..." />

      <label htmlFor="tags" className="lbl gap">Tags (comma separated, max 8)</label>
      <input id="tags" name="tags" className="input" maxLength={400} defaultValue={item?.tags?.join(", ") ?? ""} />

      <div className="row">
        <label htmlFor="summary" className="lbl">Summary (Markdown)</label>
        <button type="button" className="btn ghost" onClick={() => setPreview(!preview)}>
          {preview ? "Back to writing" : "Preview"}
        </button>
      </div>
      {preview ? (
        <div className="box preview">
          <Markdown>{summary || "_No summary yet._"}</Markdown>
          <strong>My take</strong>
          <Markdown>{commentary || "_No commentary yet._"}</Markdown>
        </div>
      ) : null}
      <div hidden={preview}>
        <textarea id="summary" name="summary" maxLength={3000} value={summary}
          onChange={(e) => setSummary(e.target.value)} placeholder="What the source says, in 2 to 4 sentences." />
        <label htmlFor="commentary" className="lbl gap">My take (Markdown)</label>
        <textarea id="commentary" name="commentary" maxLength={3000} value={commentary}
          onChange={(e) => setCommentary(e.target.value)} placeholder="Why it is worth reading, what to watch out for." />
      </div>

      <label className="check">
        <input type="checkbox" name="published" defaultChecked={item?.published ?? false} />
        Published (visible to everyone)
      </label>

      <div className="row">
        <span className="meta">{summary.length + commentary.length} characters</span>
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
      {state ? <p className={state.ok ? "okm" : "err"} role="status">{state.message}</p> : null}
    </form>
  );
}
