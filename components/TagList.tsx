// Danh sách tag. linked = false khi nằm trong một thẻ <a> khác (thẻ bài viết)
import Link from "next/link";

export function TagList({ tags, linked = true }: { tags: string[]; linked?: boolean }) {
  if (!tags.length) return null;
  return (
    <ul className="tags" aria-label="Tags">
      {tags.map((t) => (
        <li key={t}>{linked ? <Link href={`/tags/${t}`}>#{t}</Link> : <span>#{t}</span>}</li>
      ))}
    </ul>
  );
}
