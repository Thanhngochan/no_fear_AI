import { requireAdmin } from "@/lib/admin";
import { LibraryEditor } from "@/components/LibraryEditor";

export default async function NewLibraryItem() {
  await requireAdmin();
  return (
    <article className="wide">
      <h1>New source</h1>
      <LibraryEditor />
    </article>
  );
}
