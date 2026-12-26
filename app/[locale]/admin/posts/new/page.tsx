import { requireAdmin } from "@/lib/admin";
import { PostEditor } from "@/components/PostEditor";

export default async function NewPost() {
  await requireAdmin();
  return (
    <article className="wide">
      <h1>New post</h1>
      <PostEditor />
    </article>
  );
}
