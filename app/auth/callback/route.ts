// Người dùng bấm link trong email (hoặc quay về từ Google/Apple) sẽ tới đây.
// Ta đổi "code" một lần lấy phiên đăng nhập, rồi đưa họ về trang cũ.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { localePath, splitLocale } from "@/lib/i18n";
import { safeNextPath } from "@/lib/safe-redirect";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  let reason = "session";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    // Thường gặp: mở link email ở trình duyệt khác (thiếu cookie PKCE), hoặc code đã dùng rồi.
    // Ghi lý do vào log Vercel (không ghi code hay token)
    console.error("auth callback: exchange failed", { status: error.status, code: error.code, message: error.message });
  } else {
    // Không có code: Supabase/Google/Apple trả lỗi về qua query
    const err = searchParams.get("error");
    const errCode = searchParams.get("error_code");
    console.error("auth callback: no code", {
      error: err?.slice(0, 100),
      error_code: errCode?.slice(0, 100),
      error_description: searchParams.get("error_description")?.slice(0, 300),
    });
    reason = errCode === "otp_expired" ? "expired" : err === "access_denied" ? "cancelled" : "provider";
  }

  // Về trang đăng nhập với mã lý do cố định (không đưa chữ từ URL lên trang), vẫn nhớ trang cũ
  const back = next === "/" ? "" : `&next=${encodeURIComponent(next)}`;
  const login = localePath(splitLocale(next).locale, "/login");
  return NextResponse.redirect(`${origin}${login}?error=${reason}${back}`);
}
