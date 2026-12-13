// Supabase client dùng trong TRÌNH DUYỆT (Client Components, có "use client").
// Publishable key được phép lộ ra trình duyệt: an toàn là nhờ RLS trong database.
import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";

export function createClient() {
  return createBrowserClient(env.supabaseUrl!, env.supabaseKey!);
}
