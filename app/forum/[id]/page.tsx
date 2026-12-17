// Trang một chủ đề: nội dung + các câu trả lời + form trả lời
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getReplies, getThread } from "@/lib/forum";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { idSchema } from "@/lib/validation";
import { TOPICS } from "@/lib/types";
import { Markdown } from "@/components/Markdown";
import { ReplyForm } from "@/components/ReplyForm";
import { ForumRules } from "@/components/ForumRules";
import { SignInPrompt } from "@/components/SignInPrompt";
import { deleteReply, deleteThread, reportReply, reportThread } from "@/app/forum/actions";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = idSchema.safeParse((await params).id);
  const thread = id.success ? await getThread(id.data) : null;
  if (!thread || thread.is_hidden) return { title: "Forum" };
  // Mô tả cho Google / bản xem trước: đoạn đầu của bài, bỏ ký hiệu Markdown
  const description = thread.body
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  return pageMeta({ title: thread.title, description, path: `/forum/${thread.id}`, type: "article" });
}

export default async function ThreadPage({ params }: Props) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const [thread, replies, user] = await Promise.all([getThread(id.data), getReplies(id.data), getCurrentUser()]);
  if (!thread) notFound();
  const mine = user?.id === thread.user_id;
  const visibleReplies = replies.filter((r) => !r.is_hidden).length;

  return (
    <div className="band">
      <article>
        <Link className="back" href="/forum">← Forum</Link>
        <div className="meta">
          <span className="tag t-topic">{TOPICS[thread.topic]}</span>
          <span>{thread.author}{mine ? " (you)" : ""}</span>
          <span>{formatDate(thread.created_at, true)}</span>
        </div>
        {thread.is_hidden ? (
          <p className="hidden">This thread was reported and is hidden while a moderator reviews it.</p>
        ) : null}
        <h1>{thread.title}</h1>
        {/* Nội dung do người dùng viết: userContent chặn ảnh từ web ngoài */}
        <Markdown userContent>{thread.body}</Markdown>

        {user ? (
          <form action={mine ? deleteThread : reportThread} className="acts">
            <input type="hidden" name="id" value={thread.id} />
            <button className="link">{mine ? "Delete thread" : "Report thread"}</button>
          </form>
        ) : null}

        <section className="comments" aria-labelledby="replies-title">
          <h2 id="replies-title">Replies ({visibleReplies})</h2>
          {replies.length === 0 ? <p className="meta">No replies yet. Be the first.</p> : null}
          {replies.map((r) => (
            <div className="cm" key={r.id}>
              <div className="head">
                <strong>{r.author}{user?.id === r.user_id ? " (you)" : ""}</strong>
                <span className="meta">{formatDate(r.created_at, true)}</span>
              </div>
              {r.is_hidden ? <p className="hidden">This reply was reported and is hidden for review.</p> : null}
              <p>{r.body}</p>
              {user && !(r.is_hidden && user.id !== r.user_id) ? (
                <form action={user.id === r.user_id ? deleteReply : reportReply} className="acts">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="threadId" value={thread.id} />
                  <button className="link">{user.id === r.user_id ? "Delete" : "Report"}</button>
                </form>
              ) : null}
            </div>
          ))}

          {!isSupabaseConfigured ? (
            <div className="box"><p className="lead">Replies turn on after you connect Supabase (see README).</p></div>
          ) : thread.is_hidden ? null : user ? (
            <ReplyForm threadId={thread.id} userName={user.name} />
          ) : (
            <SignInPrompt
              text="Sign in to reply. Reading is open to everyone."
              action="Sign in to reply"
              next={`/forum/${thread.id}#replies-title`}
            />
          )}
        </section>
        <ForumRules />
      </article>
    </div>
  );
}
