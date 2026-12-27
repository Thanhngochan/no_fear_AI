"use server";
// Form đăng ký nhận tin qua email. Thứ tự kiểm tra: Zod -> chống bot -> database.
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";
import { emailSchema } from "@/lib/validation";
import { verifyTurnstile } from "@/lib/turnstile";
import { getActionT } from "@/lib/i18n-action";

export type SubscribeState = { ok: boolean; message: string } | null;

const sourceSchema = z.enum(["guides", "paper-check"]).catch("guides");

export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const t = await getActionT();
  const email = emailSchema.safeParse(String(formData.get("email") ?? "").trim());
  if (!email.success) return { ok: false, message: t("Please enter a valid email address.", "Email chưa đúng. Bạn xem lại nhé.") };
  if (!isSupabaseConfigured) return { ok: false, message: t("Sign-up is not available right now.", "Hiện chưa đăng ký được.") };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: t("Bot check failed. Please try again.", "Chưa xác nhận được bạn không phải robot. Bạn thử lại nhé.") };
  }

  const supabase = createClient(env.supabaseUrl!, env.supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await supabase.rpc("subscribe", {
    p_email: email.data,
    p_source: sourceSchema.parse(formData.get("source")),
  });
  if (error) {
    return {
      ok: false,
      message: error.message.includes("rate_limited")
        ? t("Too many sign-ups right now. Please try again in a few minutes.", "Đang có quá nhiều lượt đăng ký. Bạn thử lại sau vài phút nhé.")
        : t("Could not sign you up. Please try again.", "Chưa đăng ký được. Bạn thử lại nhé."),
    };
  }
  // Email đã có trong danh sách cũng nhận cùng câu này (không tiết lộ ai đã đăng ký)
  return { ok: true, message: t("Thanks! You're on the list.", "Cảm ơn bạn! Đã ghi email của bạn vào danh sách.") };
}
