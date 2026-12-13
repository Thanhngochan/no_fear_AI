"use server";
// Server Actions cho Forum. Cùng thứ tự kiểm tra như bình luận:
// đã đăng nhập? -> Zod hợp lệ? -> chống bot -> ghi DB (RLS + trigger chặn lần cuối).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { idSchema, replySchema, threadSchema } from "@/lib/validation";
import { verifyTurnstile } from "@/lib/turnstile";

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

function friendlyError(message: string) {
  return message.includes("rate_limited")
    ? "Slow down: please wait a little before posting again."
    : "Could not save. Please try again.";
}

export async function createThread(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await signedInClient();
  if (!supabase) return { ok: false, message: "Please sign in to start a thread." };

  const parsed = threadSchema.safeParse({
    topic: formData.get("topic"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid post." };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: "Bot check failed. Please try again." };
  }

  const { data, error } = await supabase.from("threads").insert(parsed.data).select("id").single();
  if (error || !data) return { ok: false, message: friendlyError(error?.message ?? "") };

  revalidatePath("/forum");
  redirect(`/forum/${data.id}`);
}

export async function addReply(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await signedInClient();
  if (!supabase) return { ok: false, message: "Please sign in to reply." };

  const parsed = replySchema.safeParse({ threadId: formData.get("threadId"), body: formData.get("body") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid reply." };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: "Bot check failed. Please try again." };
  }

  const { error } = await supabase
    .from("replies")
    .insert({ thread_id: parsed.data.threadId, body: parsed.data.body });
  if (error) return { ok: false, message: friendlyError(error.message) };

  revalidatePath(`/forum/${parsed.data.threadId}`);
  return { ok: true, message: "Reply posted." };
}

// Xoá: RLS chỉ cho xoá bài của chính mình (hoặc admin)
export async function deleteThread(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const supabase = await signedInClient();
  if (!id.success || !supabase) return;
  await supabase.from("threads").delete().eq("id", id.data);
  revalidatePath("/forum");
  redirect("/forum");
}

export async function deleteReply(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const threadId = idSchema.safeParse(formData.get("threadId"));
  const supabase = await signedInClient();
  if (!id.success || !threadId.success || !supabase) return;
  await supabase.from("replies").delete().eq("id", id.data);
  revalidatePath(`/forum/${threadId.data}`);
}

// Báo cáo: báo trùng sẽ bị ràng buộc unique trong database chặn lại
export async function reportThread(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const supabase = await signedInClient();
  if (!id.success || !supabase) return;
  await supabase.from("reports").insert({ thread_id: id.data });
  revalidatePath(`/forum/${id.data}`);
}

export async function reportReply(formData: FormData) {
  const id = idSchema.safeParse(formData.get("id"));
  const threadId = idSchema.safeParse(formData.get("threadId"));
  const supabase = await signedInClient();
  if (!id.success || !threadId.success || !supabase) return;
  await supabase.from("reports").insert({ reply_id: id.data });
  revalidatePath(`/forum/${threadId.data}`);
}
