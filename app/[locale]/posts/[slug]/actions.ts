"use server";
// Server Actions: code chạy trên SERVER khi người dùng gửi form.
// Thứ tự kiểm tra: đã đăng nhập? -> dữ liệu hợp lệ (Zod)? -> chống bot -> ghi DB.
// Dù code ở đây có sót lỗi, RLS + constraint trong database vẫn chặn lại.
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { commentIdSchema, commentSchema, validationMessage } from "@/lib/validation";
import { verifyTurnstile } from "@/lib/turnstile";
import { translator } from "@/lib/i18n";
import { getActionLocale, revalidateBoth } from "@/lib/i18n-action";

export type FormState = { ok: boolean; message: string } | null;

export async function addComment(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = await getActionLocale();
  const t = translator(locale);
  if (!isSupabaseConfigured) {
    return { ok: false, message: t("Comments are off until Supabase is connected.", "Chưa bình luận được vì web chưa kết nối Supabase.") };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: t("Please sign in to comment.", "Bạn đăng nhập để bình luận nhé.") };

  const parsed = commentSchema.safeParse({
    postId: formData.get("postId"),
    slug: formData.get("slug"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, message: validationMessage(parsed.error, locale) };
  }

  const human = await verifyTurnstile(formData.get("cf-turnstile-response") as string | null);
  if (!human) return { ok: false, message: t("Bot check failed. Please try again.", "Chưa xác nhận được bạn không phải robot. Bạn thử lại nhé.") };

  const { error } = await supabase
    .from("comments")
    .insert({ post_id: parsed.data.postId, body: parsed.data.body });

  if (error) {
    // Không đưa lỗi gốc của database cho người dùng (tránh lộ thông tin)
    if (error.message.includes("rate_limited")) {
      return { ok: false, message: t("Slow down: please wait a little before commenting again.", "Bạn gửi hơi nhanh. Đợi một chút rồi bình luận tiếp nhé.") };
    }
    console.error("addComment failed", error.code);
    return { ok: false, message: t("Could not post your comment. Please try again.", "Chưa gửi được bình luận. Bạn thử lại nhé.") };
  }

  revalidateBoth(`/posts/${parsed.data.slug}`);
  return { ok: true, message: t("Comment posted.", "Đã gửi bình luận.") };
}

export async function deleteComment(formData: FormData) {
  const parsed = commentIdSchema.safeParse({
    commentId: formData.get("commentId"),
    slug: formData.get("slug"),
  });
  if (!parsed.success || !isSupabaseConfigured) return;

  const supabase = await createClient();
  // RLS chỉ cho xoá bình luận của chính mình. Bình luận của người khác
  // sẽ đơn giản là "không xoá được dòng nào".
  await supabase.from("comments").delete().eq("id", parsed.data.commentId);
  revalidateBoth(`/posts/${parsed.data.slug}`);
}

export async function reportComment(formData: FormData) {
  const parsed = commentIdSchema.safeParse({
    commentId: formData.get("commentId"),
    slug: formData.get("slug"),
  });
  if (!parsed.success || !isSupabaseConfigured) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // Báo cáo trùng sẽ bị chặn bởi ràng buộc unique trong database
  await supabase.from("reports").insert({ comment_id: parsed.data.commentId });
  revalidateBoth(`/posts/${parsed.data.slug}`);
}
