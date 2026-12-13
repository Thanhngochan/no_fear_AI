// Kiểm tra quyền admin ở SERVER. Trang /admin và mọi Server Action của admin
// đều gọi hàm này. Dù có ai vượt qua được, RLS trong database vẫn chặn.
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function getAdminClient() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: isAdmin } = await supabase.rpc("is_admin");
  return isAdmin === true ? supabase : null;
}

// Dùng trong trang: không phải admin thì trả về 404 (không tiết lộ trang có tồn tại)
export async function requireAdmin() {
  const supabase = await getAdminClient();
  if (!supabase) notFound();
  return supabase;
}
