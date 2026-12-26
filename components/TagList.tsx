// Danh sách tag. linked = false khi nằm trong một thẻ <a> khác (thẻ bài viết)
import Link from "@/components/SiteLink";

export function TagList({ tags, linked = true }: { tags: string[]; linked?: boolean }) {
  if (!tags.length) return null;
  return (
    <ul className="tags" aria-label="Tag">
      {tags.map((t) => (
        <li key={t}>{linked ? <Link href={`/tags/${t}`}>#{t}</Link> : <span>#{t}</span>}</li>
      ))}
    </ul>
  );
}
