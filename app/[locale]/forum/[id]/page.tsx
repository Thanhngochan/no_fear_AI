// Trang một chủ đề: nội dung + các câu trả lời + form trả lời
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { notFound } from "next/navigation";
import { getReplies, getThread, requireForum } from "@/lib/forum";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { idSchema } from "@/lib/validation";
import { topicNames } from "@/lib/types";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { Markdown } from "@/components/Markdown";
import { ReplyForm } from "@/components/ReplyForm";
import { ForumRules } from "@/components/ForumRules";
import { SignInPrompt } from "@/components/SignInPrompt";
import { deleteReply, deleteThread, reportReply, reportThread } from "@/app/[locale]/forum/actions";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireForum();
  const id = idSchema.safeParse((await params).id);
  const locale = await getLocale();
  const thread = id.success ? await getThread(id.data) : null;
  if (!thread || thread.is_hidden) return { title: locale === "vi" ? "Diễn đàn" : "Forum" };
  // Mô tả cho Google / bản xem trước: đoạn đầu của bài, bỏ ký hiệu Markdown
  const description = thread.body
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  // Người dùng viết bằng thứ tiếng nào thì hiện thứ tiếng đó, nên chỉ có một bản cho Google
  return pageMeta({ locale, available: ["en"], title: thread.title, description, path: `/forum/${thread.id}`, type: "article" });
}

export default async function ThreadPage({ params }: Props) {
  await requireForum();
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const [thread, replies, user] = await Promise.all([getThread(id.data), getReplies(id.data), getCurrentUser()]);
  if (!thread) notFound();
  const locale = await getLocale();
  const t = translator(locale);
  const mine = user?.id === thread.user_id;
  const visibleReplies = replies.filter((r) => !r.is_hidden).length;

  return (
    <div className="band">
      <article>
        <Link className="back" href="/forum">← {t("Forum", "Diễn đàn")}</Link>
        <div className="meta">
          <span className="tag t-topic">{topicNames(locale)[thread.topic]}</span>
          <span>{thread.author}{mine ? t(" (you)", " (bạn)") : ""}</span>
          <span>{formatDate(thread.created_at, true, locale)}</span>
        </div>
        {thread.is_hidden ? (
          <p className="hidden">
            {t(
              "This thread was reported and is hidden while a moderator reviews it.",
              "Chủ đề này bị báo cáo và đang được ẩn để người quản trị xem lại.",
            )}
          </p>
        ) : null}
        <h1>{thread.title}</h1>
        {/* Nội dung do người dùng viết: userContent chặn ảnh từ web ngoài */}
        <Markdown userContent locale={locale}>{thread.body}</Markdown>

        {user ? (
          <form action={mine ? deleteThread : reportThread} className="acts">
            <input type="hidden" name="id" value={thread.id} />
            <button className="link">{mine ? t("Delete thread", "Xoá chủ đề") : t("Report thread", "Báo cáo chủ đề")}</button>
          </form>
        ) : null}

        <section className="comments" aria-labelledby="replies-title">
          <h2 id="replies-title">{t("Replies", "Trả lời")} ({visibleReplies})</h2>
          {replies.length === 0 ? <p className="meta">{t("No replies yet. Be the first.", "Chưa có trả lời nào. Bạn viết đầu tiên nhé.")}</p> : null}
          {replies.map((r) => (
            <div className="cm" key={r.id}>
              <div className="head">
                <strong>{r.author}{user?.id === r.user_id ? t(" (you)", " (bạn)") : ""}</strong>
                <span className="meta">{formatDate(r.created_at, true, locale)}</span>
              </div>
              {r.is_hidden ? <p className="hidden">{t("This reply was reported and is hidden for review.", "Trả lời này bị báo cáo và đang được ẩn để xem lại.")}</p> : null}
              <p>{r.body}</p>
              {user && !(r.is_hidden && user.id !== r.user_id) ? (
                <form action={user.id === r.user_id ? deleteReply : reportReply} className="acts">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="threadId" value={thread.id} />
                  <button className="link">{user.id === r.user_id ? t("Delete", "Xoá") : t("Report", "Báo cáo")}</button>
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
              text={t("Sign in to reply. Reading is open to everyone.", "Đăng nhập để trả lời. Ai cũng đọc được, không cần tài khoản.")}
              action={t("Sign in to reply", "Đăng nhập để trả lời")}
              next={`/forum/${thread.id}#replies-title`}
            />
          )}
        </section>
        <ForumRules />
      </article>
    </div>
  );
}
