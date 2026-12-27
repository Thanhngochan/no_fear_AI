// Mọi trang trong /admin đi qua layout này: không phải admin => 404.
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { env } from "@/lib/env";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="band">
      <nav className="tools" aria-label="Admin">
        <Link className="chip" href="/admin">Posts</Link>
        <Link className="chip" href="/admin/posts/new">New post</Link>
        <Link className="chip" href="/admin/library">Library</Link>
        <Link className="chip" href="/admin/library/new">New source</Link>
        <Link className="chip" href="/admin/reports">Reports</Link>
        <Link className="chip" href="/forum">{env.forumOpen ? "Forum" : "Forum (hidden)"}</Link>
        <Link className="chip" href="/admin/stats">Stats</Link>
      </nav>
      {children}
    </div>
  );
}
