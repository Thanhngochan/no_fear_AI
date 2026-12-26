// Danh sách bình luận (Server Component: chạy trên server, không gửi JS thừa xuống trình duyệt).
// Nội dung bình luận được in ra dưới dạng {text}: React tự "escape",
// nên "<script>" chỉ hiện ra như chữ, không chạy được.
import { getComments, getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { CommentForm } from "@/components/CommentForm";
import { SignInPrompt } from "@/components/SignInPrompt";
import { deleteComment, reportComment } from "@/app/[locale]/posts/[slug]/actions";

export async function Comments({ postId, slug }: { postId: string; slug: string }) {
  const [comments, user, locale] = await Promise.all([getComments(postId), getCurrentUser(), getLocale()]);
  const t = translator(locale);

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">{t("Comments", "Bình luận")} ({comments.filter((c) => !c.is_hidden).length})</h2>
      {comments.length === 0 ? <p className="meta">{t("No comments yet. Be the first.", "Chưa có bình luận nào. Bạn viết đầu tiên nhé.")}</p> : null}

      {comments.map((c) => (
        <div className="cm" key={c.id}>
          <div className="head">
            <strong>
              {c.author}
              {user?.id === c.user_id ? t(" (you)", " (bạn)") : ""}
            </strong>
            <span className="meta">{formatDate(c.created_at, true, locale)}</span>
          </div>
          {c.is_hidden ? (
            <p className="hidden">
              {t(
                "This comment was reported and is hidden while a moderator reviews it.",
                "Bình luận này bị báo cáo và đang được ẩn để người quản trị xem lại.",
              )}
            </p>
          ) : null}
          <p>{c.body}</p>
          {user && !(c.is_hidden && user.id !== c.user_id) ? (
            <form action={user.id === c.user_id ? deleteComment : reportComment} className="acts">
              <input type="hidden" name="commentId" value={c.id} />
              <input type="hidden" name="slug" value={slug} />
              <button className="link">{user.id === c.user_id ? t("Delete", "Xoá") : t("Report", "Báo cáo")}</button>
            </form>
          ) : null}
        </div>
      ))}

      {!isSupabaseConfigured ? (
        <div className="box">
          <p className="lead">Comments turn on after you connect Supabase (see README).</p>
        </div>
      ) : user ? (
        <CommentForm postId={postId} slug={slug} userName={user.name} />
      ) : (
        <SignInPrompt
          text={t(
            "Sign in to join the conversation. Reading is open to everyone.",
            "Đăng nhập để bình luận. Ai cũng đọc được, không cần tài khoản.",
          )}
          action={t("Sign in to comment", "Đăng nhập để bình luận")}
          next={`/posts/${slug}#comments-title`}
        />
      )}
    </section>
  );
}
