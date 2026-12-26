// Chạy trước MỌI request (xem /proxy.ts ở thư mục gốc).
// Việc của nó: làm mới phiên đăng nhập (token) và lưu lại vào cookie.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env, isSupabaseConfigured } from "@/lib/env";

// rewriteTo: địa chỉ bên trong Next.js nếu khác địa chỉ người đọc thấy (bản tiếng Anh, xem /proxy.ts)
export async function updateSession(request: NextRequest, rewriteTo?: URL) {
  const respond = () =>
    rewriteTo ? NextResponse.rewrite(rewriteTo, { request }) : NextResponse.next({ request });
  let response = respond();

  // Chưa cấu hình Supabase (đang chạy bằng dữ liệu mẫu) thì bỏ qua.
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(env.supabaseUrl!, env.supabaseKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = respond();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // QUAN TRỌNG: không chèn code nào giữa createServerClient và getClaims(),
  // nếu không người dùng có thể bị đăng xuất ngẫu nhiên.
  await supabase.auth.getClaims();

  // Blog cho phép đọc tự do nên không chặn trang nào ở đây.
  // Quyền bình luận được kiểm tra trong Server Action + RLS.
  return response;
}
