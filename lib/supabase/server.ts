// Supabase client dùng ở phía SERVER (Server Components, Server Actions, Route Handlers).
// Nó đọc/ghi cookie đăng nhập của người dùng để biết "ai đang gửi yêu cầu".
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

// Có cookie đăng nhập hay không. Chỉ để đoán nhanh nên hiện gì: muốn chắc chắn ai đang đăng nhập thì gọi getUser().
export async function hasSession() {
  return (await cookies()).getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
}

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
