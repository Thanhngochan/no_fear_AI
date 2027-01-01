// Đọc nội dung công khai (bài viết, bản dịch, thư viện, số đếm) mà không phải hỏi database ở mỗi lượt xem.
// Mỗi vòng hỏi database mất khoảng 0,1 giây, có trang cần 2-3 vòng. Next.js giữ câu trả lời 5 phút rồi tự lấy bản mới.
// Lưu bài trong /admin thì bản nhớ bị xoá ngay (refreshContent). Sửa thẳng bằng SQL thì chờ tối đa khoảng 5 phút.
// Client này không đọc cookie, nên luôn thấy đúng những gì khách thấy. Đừng dùng nó cho dữ liệu riêng của một người.
import { createClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { env, isSupabaseConfigured } from "@/lib/env";

const TAG = "content";
const SECONDS = 300;

const client = isSupabaseConfigured
  ? createClient(env.supabaseUrl!, env.supabaseKey!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      // Next.js chỉ giữ câu trả lời thành công (200), nên lỗi tạm thời không bị nhớ lại
      global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: SECONDS, tags: [TAG] } }) },
    })
  : null;

export function publicClient() {
  if (!client) throw new Error("Supabase is not configured");
  return client;
}

// Gọi trong Server Action của admin sau khi đổi nội dung
export function refreshContent() {
  updateTag(TAG);
}
