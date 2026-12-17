// Trang Forum: danh sách chủ đề, lọc bằng ?topic=<khoá trong TOPICS, lib/types.ts>
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { getThreads } from "@/lib/forum";
import { getCurrentUser, parsePage } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { TOPICS, type Topic } from "@/lib/types";
import { loginHref } from "@/lib/safe-redirect";
import { Pager } from "@/components/Pager";

export const metadata: Metadata = pageMeta({
  title: "Forum",
  description: "Ask anything about using AI at school or at work. Share a source, ask if it holds up, help each other.",
  path: "/forum",
});

export default async function ForumPage({ searchParams }: { searchParams: Promise<{ topic?: string; page?: string }> }) {
  const { topic: raw, page: rawPage } = await searchParams;
  const topic = raw && Object.hasOwn(TOPICS, raw) ? (raw as Topic) : undefined;
  const page = parsePage(rawPage);
  const [{ items: threads, hasMore }, user] = await Promise.all([getThreads(topic, page), getCurrentUser()]);
  const pageHref = (n: number) => {
    const qs = new URLSearchParams();
    if (topic) qs.set("topic", topic);
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return s ? `/forum?${s}` : "/forum";
  };

  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">Forum</h1>
          <p className="meta">Ask anything about using AI at school or at work. Share a source, ask if it holds up, help each other.</p>
        </div>
        <Link className="btn" href={user ? "/forum/new" : loginHref("/forum/new")}>
          Start a thread
        </Link>
      </div>

      <div className="tools" aria-label="Filter threads">
        <Link className={`chip${!topic ? " on" : ""}`} href="/forum">All topics</Link>
        {(Object.keys(TOPICS) as Topic[]).map((t) => (
          <Link key={t} className={`chip${topic === t ? " on" : ""}`} href={`/forum?topic=${t}`}>
            {TOPICS[t]}
          </Link>
        ))}
      </div>

      {threads.length ? (
        <ul className="threads">
          {threads.map((t) => (
            <li key={t.id}>
              <Link href={`/forum/${t.id}`}>
                <div className="meta">
                  <span className="tag t-topic">{TOPICS[t.topic]}</span>
                  <span>{t.author}{user?.id === t.user_id ? " (you)" : ""}</span>
                  <span>{formatDate(t.created_at, true)}</span>
                </div>
                <h3>{t.is_hidden ? "Hidden for review" : t.title}</h3>
                <span className="count">
                  {t.reply_count} {t.reply_count === 1 ? "reply" : "replies"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">No threads here yet. Start the first one!</div>
      )}
      <Pager page={page} hasMore={hasMore} href={pageHref} />
    </div>
  );
}
