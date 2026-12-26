// Duyệt nội dung bị báo cáo. Mỗi mục: nội dung, số lần báo cáo, lý do,
// và các nút: Hide / Unhide, Delete, Dismiss (bỏ qua báo cáo).
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDate } from "@/lib/format";
import { deleteItem, dismissReports, setHidden } from "@/app/[locale]/admin/actions";

type Kind = "comment" | "thread" | "reply";
type Item = { kind: Kind; id: number; text: string; hidden: boolean; created_at: string; link: string; count: number; reasons: string[] };

export default async function Reports() {
  const supabase = await requireAdmin();
  const { data: reports } = await supabase
    .from("reports")
    .select("comment_id, thread_id, reply_id, reason, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  // Gom báo cáo theo từng nội dung
  const groups = new Map<string, { kind: Kind; id: number; count: number; reasons: string[] }>();
  for (const r of reports ?? []) {
    const kind: Kind = r.comment_id ? "comment" : r.thread_id ? "thread" : "reply";
    const id = (r.comment_id ?? r.thread_id ?? r.reply_id) as number;
    const g = groups.get(`${kind}:${id}`) ?? { kind, id, count: 0, reasons: [] };
    g.count += 1;
    if (r.reason) g.reasons.push(r.reason as string);
    groups.set(`${kind}:${id}`, g);
  }
  const idsOf = (k: Kind) => [...groups.values()].filter((g) => g.kind === k).map((g) => g.id);

  const [comments, threads, replies] = await Promise.all([
    idsOf("comment").length
      ? supabase.from("comments").select("id, body, is_hidden, created_at, posts(slug)").in("id", idsOf("comment"))
      : { data: [] },
    idsOf("thread").length
      ? supabase.from("threads").select("id, title, body, is_hidden, created_at").in("id", idsOf("thread"))
      : { data: [] },
    idsOf("reply").length
      ? supabase.from("replies").select("id, body, is_hidden, created_at, thread_id").in("id", idsOf("reply"))
      : { data: [] },
  ]);

  const items: Item[] = [];
  const add = (kind: Kind, id: number, text: string, hidden: boolean, created_at: string, link: string) => {
    const g = groups.get(`${kind}:${id}`);
    if (g) items.push({ kind, id, text, hidden, created_at, link, count: g.count, reasons: g.reasons });
  };
  for (const c of comments.data ?? []) {
    const post = Array.isArray(c.posts) ? c.posts[0] : c.posts;
    add("comment", c.id, c.body, c.is_hidden, c.created_at, `/posts/${(post as { slug?: string } | null)?.slug ?? ""}`);
  }
  for (const t of threads.data ?? []) add("thread", t.id, `${t.title}\n\n${t.body}`, t.is_hidden, t.created_at, `/forum/${t.id}`);
  for (const r of replies.data ?? []) add("reply", r.id, r.body, r.is_hidden, r.created_at, `/forum/${r.thread_id}`);
  items.sort((a, b) => b.count - a.count);

  return (
    <>
      <h1 className="ft">Reports</h1>
      <p className="meta">Content reported by 3 different people is hidden automatically until you decide.</p>
      {items.length === 0 ? <div className="empty">Nothing reported. 🎉</div> : null}
      {items.map((it) => (
        <div className="cm" key={`${it.kind}:${it.id}`}>
          <div className="head">
            <strong>
              {it.kind} · {it.count} report{it.count === 1 ? "" : "s"} · {it.hidden ? "hidden" : "visible"}
            </strong>
            <span className="meta">{formatDate(it.created_at, true)}</span>
          </div>
          <p>{it.text}</p>
          {it.reasons.length ? <p className="meta">Reasons: {it.reasons.join(" · ")}</p> : null}
          <div className="row start">
            <Link className="link" href={it.link}>Open</Link>
            <form action={setHidden}>
              <input type="hidden" name="kind" value={it.kind} />
              <input type="hidden" name="id" value={it.id} />
              <input type="hidden" name="hidden" value={String(!it.hidden)} />
              <button className="link">{it.hidden ? "Unhide" : "Hide"}</button>
            </form>
            <form action={dismissReports}>
              <input type="hidden" name="kind" value={it.kind} />
              <input type="hidden" name="id" value={it.id} />
              <button className="link">Dismiss reports</button>
            </form>
            <form action={deleteItem}>
              <input type="hidden" name="kind" value={it.kind} />
              <input type="hidden" name="id" value={it.id} />
              <button className="link">Delete</button>
            </form>
          </div>
        </div>
      ))}
    </>
  );
}
