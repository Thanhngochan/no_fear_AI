// Ghi sự kiện Paper Check vào Supabase (chỉ chạy trên server).
// Không lưu nội dung người dùng gõ, IP hay tài khoản: chỉ loại đầu vào và loại kết quả.
// Lỗi ghi thống kê không bao giờ được làm hỏng trang, nên mọi lỗi đều bị bỏ qua.
import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";
import type { PcEvent, PcOutcome } from "./outcome";

export async function logPaperCheckEvent(event: PcEvent, { kind, result }: PcOutcome): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    // Client không đăng nhập (vai trò anon): hàm log_paper_check_event tự kiểm tra dữ liệu
    const supabase = createClient(env.supabaseUrl!, env.supabaseKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await supabase.rpc("log_paper_check_event", { p_event: event, p_input_kind: kind, p_result: result });
  } catch {
    // bỏ qua
  }
}
