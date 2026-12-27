"use server";
// Server Actions cho Forum. Cùng thứ tự kiểm tra như bình luận:
// đã đăng nhập? -> Zod hợp lệ? -> chống bot -> ghi DB (RLS + trigger chặn lần cuối).
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { idSchema, replySchema, threadSchema, validationMessage } from "@/lib/validation";
import { canUseForum } from "@/lib/forum";
import { verifyTurnstile } from "@/lib/turnstile";
import { getActionLocale, revalidateBoth } from "@/lib/i18n-action";
import { localePath, translator, type Translate } from "@/lib/i18n";

export type FormState = { ok: boolean; message: string } | null;

// Lấy người dùng hiện tại, hoặc null nếu chưa đăng nhập / chưa có Supabase
async function signedInClient() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? supabase : null;
}

function friendlyError(message: string, t: Translate) {
  return message.includes("rate_limited")
    ? t("Slow down: please wait a little before posting again.", "Bạn gửi hơi nhanh. Đợi một chút rồi gửi tiếp nhé.")
    : t("Could not save. Please try again.", "Chưa lưu được. Bạn thử lại nhé.");
}

export async function createThread(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = await getActionLocale();
  const t = translator(locale);
  const supabase = await signedInClient();
  if (!supabase) return { ok: false, message: t("Please sign in to start a thread.", "Bạn đăng nhập để mở chủ đề nhé.") };
  if (!(await canUseForum())) return { ok: false, message: t("The forum is closed for now.", "Diễn đàn đang tạm đóng.") };

  const parsed = threadSchema.safeParse({
    topic: formData.get("topic"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, message: validationMessage(parsed.error, locale) };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: t("Bot check failed. Please try again.", "Chưa xác nhận được bạn không phải robot. Bạn thử lại nhé.") };
  }

  const { data, error } = await supabase.from("threads").insert(parsed.data).select("id").single();
  if (error || !data) return { ok: false, message: friendlyError(error?.message ?? "", t) };

  revalidateBoth("/forum");
  redirect(localePath(locale, `/forum/${data.id}`));
}

export async function addReply(_prev: FormState, formData: FormData): Promise<FormState> {
  const locale = await getActionLocale();
  const t = translator(locale);
  const supabase = await signedInClient();
  if (!supabase) return { ok: false, message: t("Please sign in to reply.", "Bạn đăng nhập để trả lời nhé.") };
  if (!(await canUseForum())) return { ok: false, message: t("The forum is closed for now.", "Diễn đàn đang tạm đóng.") };

  const parsed = replySchema.safeParse({ threadId: formData.get("threadId"), body: formData.get("body") });
  if (!parsed.success) return { ok: false, message: validationMessage(parsed.error, locale) };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: t("Bot check failed. Please try again.", "Chưa xác nhận được bạn không phải robot. Bạn thử lại nhé.") };
  }

  const { error } = await supabase
    .from("replies")
    .insert({ thread_id: parsed.data.threadId, body: parsed.data.body });
  if (error) return { ok: false, message: friendlyError(error.message, t) };

  revalidateBoth(`/forum/${parsed.data.threadId}`);
  return { ok: true, message: t("Reply posted.", "Đã gửi trả lời.") };
}

// Xoá: RLS chỉ cho xoá bài của chính mình (hoặc admin)
export async function deleteThread(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const supabase = await signedInClient();
  if (!id.success || !supabase) return;
  await supabase.from("threads").delete().eq("id", id.data);
  revalidateBoth("/forum");
  redirect(localePath(await getActionLocale(), "/forum"));
}

export async function deleteReply(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const threadId = idSchema.safeParse(formData.get("threadId"));
  const supabase = await signedInClient();
  if (!id.success || !threadId.success || !supabase) return;
  await supabase.from("replies").delete().eq("id", id.data);
  revalidateBoth(`/forum/${threadId.data}`);
}

// Báo cáo: báo trùng sẽ bị ràng buộc unique trong database chặn lại
export async function reportThread(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const supabase = await signedInClient();
  if (!id.success || !supabase) return;
  await supabase.from("reports").insert({ thread_id: id.data });
  revalidateBoth(`/forum/${id.data}`);
}

export async function reportReply(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const threadId = idSchema.safeParse(formData.get("threadId"));
  const supabase = await signedInClient();
  if (!id.success || !threadId.success || !supabase) return;
  await supabase.from("reports").insert({ reply_id: id.data });
  revalidateBoth(`/forum/${threadId.data}`);
}
