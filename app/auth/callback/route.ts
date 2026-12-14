// Người dùng bấm link trong email (hoặc quay về từ Google/Apple) sẽ tới đây.
// Ta đổi "code" một lần lấy phiên đăng nhập, rồi đưa họ về trang cũ.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/safe-redirect";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    // Ghi lý do vào log Vercel (không ghi code hay token)
    console.error("auth callback: exchange failed", { status: error.status, code: error.code, message: error.message });
  } else {
    // Không có code: Supabase/Google/Apple trả lỗi về qua query (ví dụ người dùng bấm Huỷ)
    console.error("auth callback: no code", {
      error: searchParams.get("error")?.slice(0, 100),
      error_code: searchParams.get("error_code")?.slice(0, 100),
      error_description: searchParams.get("error_description")?.slice(0, 300),
    });
  }

  // Link hỏng/hết hạn, hoặc người dùng bấm Huỷ ở Google: về trang đăng nhập, vẫn nhớ trang cũ
  const back = next === "/" ? "" : `&next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(`${origin}/login?error=1${back}`);
}
