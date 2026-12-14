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
  }
  // Link hỏng/hết hạn, hoặc người dùng bấm Huỷ ở Google: về trang đăng nhập, vẫn nhớ trang cũ
  const back = next === "/" ? "" : `&next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(`${origin}/login?error=1${back}`);
}
