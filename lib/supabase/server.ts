// Supabase client dùng ở phía SERVER (Server Components, Server Actions, Route Handlers).
// Nó đọc/ghi cookie đăng nhập của người dùng để biết "ai đang gửi yêu cầu".
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(env.supabaseUrl!, env.supabaseKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Component không được ghi cookie. Không sao: proxy.ts
          // đã làm mới phiên đăng nhập trước khi trang được render.
        }
      },
    },
  });
}
