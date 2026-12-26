import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { idSchema } from "@/lib/validation";
import { LibraryEditor } from "@/components/LibraryEditor";
import { deleteLibraryItem } from "@/app/[locale]/admin/actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditLibraryItem({ params, searchParams }: Props) {
  const supabase = await requireAdmin();
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const { data: item } = await supabase
    .from("library_items")
    .select("id, kind, title, authors, year, url, category, tags, summary, commentary, published")
    .eq("id", id.data)
    .maybeSingle();
  if (!item) notFound();
  const { saved } = await searchParams;

  return (
    <article className="wide">
      <div className="fhead">
        <h1>Edit source</h1>
        {item.published ? <Link className="btn ghost" href={`/library#item-${item.id}`}>View in library</Link> : null}
      </div>
      {saved ? <p className="okm">Source created.</p> : null}
      <LibraryEditor item={item} />
      <form action={deleteLibraryItem} className="box danger">
        <input type="hidden" name="id" value={item.id} />
        <p className="lead">Delete this source from the library. This cannot be undone.</p>
        <button className="btn ghost">Delete source</button>
      </form>
    </article>
  );
}
