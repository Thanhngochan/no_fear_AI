// Ghi sự kiện Paper Check vào Supabase (chỉ chạy trên server).
// Không lưu nội dung người dùng gõ, IP hay tài khoản: chỉ loại đầu vào và loại kết quả.
// Lỗi ghi thống kê không bao giờ được làm hỏng trang, nên mọi lỗi đều bị bỏ qua.
import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";
import type { VisitGroup } from "@/lib/check-visits";
import type { ThesisUse } from "@/lib/thesis/use-count";
import type { PcEvent, PcOutcome } from "./outcome";

async function call(fn: string, args: Record<string, string>): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    // Client không đăng nhập (vai trò anon): hàm SQL tự kiểm tra dữ liệu
    const supabase = createClient(env.supabaseUrl!, env.supabaseKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await supabase.rpc(fn, args);
  } catch {
    // bỏ qua
  }
}

export function logPaperCheckEvent(event: PcEvent, { kind, result }: PcOutcome): Promise<void> {
  return call("log_paper_check_event", { p_event: event, p_input_kind: kind, p_result: result });
}

// check_run: cộng 1 vào số đếm của ngày hôm nay cho nhóm này (migrations/010)
export function logCheckRun(group: VisitGroup): Promise<void> {
  return call("log_check_run", { p_group: group });
}

// Công cụ luận văn: cộng 1 vào số đếm của ngày hôm nay (migrations/012)
export function logThesisUse(use: ThesisUse): Promise<void> {
  return call("log_thesis_use", { p_use: use });
}
