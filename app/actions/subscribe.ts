"use server";
// Form đăng ký nhận tin qua email. Thứ tự kiểm tra: Zod -> chống bot -> database.
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";
import { emailSchema } from "@/lib/validation";
import { verifyTurnstile } from "@/lib/turnstile";

export type SubscribeState = { ok: boolean; message: string } | null;

const sourceSchema = z.enum(["home", "paper-check"]).catch("home");

export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const email = emailSchema.safeParse(String(formData.get("email") ?? "").trim());
  if (!email.success) return { ok: false, message: "Please enter a valid email address." };
  if (!isSupabaseConfigured) return { ok: false, message: "Sign-up is not available right now." };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: "Bot check failed. Please try again." };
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
        ? "Too many sign-ups right now. Please try again in a few minutes."
        : "Could not sign you up. Please try again.",
    };
  }
  // Email đã có trong danh sách cũng nhận cùng câu này (không tiết lộ ai đã đăng ký)
  return { ok: true, message: "Thanks! You're on the list." };
}
