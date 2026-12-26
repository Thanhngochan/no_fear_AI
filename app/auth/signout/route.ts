// Đăng xuất bằng POST (không dùng GET để trang khác không thể "lừa" người dùng đăng xuất).
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { isLocale, localePath } from "@/lib/i18n";

export async function POST(request: Request) {
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  // Về trang chủ của ngôn ngữ đang dùng (/auth/signout?lang=vi)
  const lang = new URL(request.url).searchParams.get("lang");
  return NextResponse.redirect(new URL(localePath(isLocale(lang) ? lang : "en", "/"), request.url), { status: 303 });
}
