// Danh sách bình luận (Server Component: chạy trên server, không gửi JS thừa xuống trình duyệt).
// Nội dung bình luận được in ra dưới dạng {text}: React tự "escape",
// nên "<script>" chỉ hiện ra như chữ, không chạy được.
import { getComments, getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { CommentForm } from "@/components/CommentForm";
import { SignInPrompt } from "@/components/SignInPrompt";
import { deleteComment, reportComment } from "@/app/posts/[slug]/actions";

export async function Comments({ postId, slug }: { postId: string; slug: string }) {
  const [comments, user] = await Promise.all([getComments(postId), getCurrentUser()]);

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">Comments ({comments.filter((c) => !c.is_hidden).length})</h2>
      {comments.length === 0 ? <p className="meta">No comments yet. Be the first.</p> : null}

      {comments.map((c) => (
        <div className="cm" key={c.id}>
          <div className="head">
            <strong>
              {c.author}
              {user?.id === c.user_id ? " (you)" : ""}
            </strong>
            <span className="meta">{formatDate(c.created_at, true)}</span>
          </div>
          {c.is_hidden ? (
            <p className="hidden">This comment was reported and is hidden while a moderator reviews it.</p>
          ) : null}
          <p>{c.body}</p>
          {user && !(c.is_hidden && user.id !== c.user_id) ? (
            <form action={user.id === c.user_id ? deleteComment : reportComment} className="acts">
              <input type="hidden" name="commentId" value={c.id} />
              <input type="hidden" name="slug" value={slug} />
              <button className="link">{user.id === c.user_id ? "Delete" : "Report"}</button>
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
          text="Sign in to join the conversation. Reading is open to everyone."
          action="Sign in to comment"
          next={`/posts/${slug}#comments-title`}
        />
      )}
    </section>
  );
}
