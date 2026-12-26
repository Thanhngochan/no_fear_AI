// Danh sách tài liệu trong Thư viện, kể cả bản nháp (RLS cho admin thấy hết)
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDate } from "@/lib/format";
import { LIBRARY_KIND_LABELS, type LibraryKind } from "@/lib/types";

export default async function AdminLibrary() {
  const supabase = await requireAdmin();
  const { data: items, error } = await supabase
    .from("library_items")
    .select("id, kind, title, authors, year, published, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <>
      <div className="fhead">
        <h1 className="ft">Library</h1>
        <Link className="btn" href="/admin/library/new">New source</Link>
      </div>
      {error ? <p className="err">Could not load the library. Has migration 004 been run?</p> : null}
      <ul className="threads">
        {(items ?? []).map((i) => (
          <li key={i.id}>
            <Link href={`/admin/library/${i.id}`}>
              <div className="meta">
                <span className={`tag k-${i.kind}`}>{LIBRARY_KIND_LABELS[i.kind as LibraryKind]}</span>
                <span className={i.published ? "okm" : "hidden"}>{i.published ? "Published" : "Draft"}</span>
                <span>Updated {formatDate(i.updated_at, true)}</span>
              </div>
              <h3>{i.title}</h3>
              <span className="count">Edit</span>
            </Link>
          </li>
        ))}
      </ul>
      {items?.length || error ? null : <div className="empty">No sources yet.</div>}
    </>
  );
}
