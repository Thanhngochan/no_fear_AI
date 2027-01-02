// Danh mục người dùng tự bấm lưu (bảng saved_lists, supabase/migrations/013_saved_lists.sql).
// Trình duyệt ghi thẳng vào Supabase bằng phiên đăng nhập của người dùng; RLS chỉ cho mỗi người đụng tới danh mục của mình.
// File này chỉ lưu danh mục tài liệu tham khảo. Không bao giờ đưa bài viết vào đây.
import type { SupabaseClient } from "@supabase/supabase-js";

export const MAX_SAVED_LENGTH = 60_000; // giống CHECK trong bảng
export type SavedList = { id: number; body: string; sources: number; created_at: string };
export type SaveOutcome = "saved" | "signed-out" | "full" | "error";

export async function saveList(db: SupabaseClient, body: string, sources: number): Promise<SaveOutcome> {
  try {
    const { error } = await db.from("saved_lists").insert({ body, sources });
    // 23505: danh mục này đã lưu rồi
    if (!error || error.code === "23505") return "saved";
    if (error.message.includes("saved_lists_full")) return "full";
    // 42501: không có quyền ghi, tức là phiên đăng nhập đã hết
    return error.code === "42501" || error.code?.startsWith("PGRST3") ? "signed-out" : "error";
  } catch {
    return "error";
  }
}

/** Dòng đầu của danh mục, để người dùng nhận ra đó là danh mục nào. */
export function previewOf(body: string, max = 140): string {
  const first = body.split("\n").find((l) => l.trim())?.trim() ?? "";
  return first.length > max ? `${first.slice(0, max).replace(/\s\S*$/, "")}…` : first;
}

/** Số nguồn: batchText() đặt mỗi nguồn một đoạn, cách nhau một dòng trống. */
export const countSources = (body: string): number => Math.min(100, Math.max(1, body.split(/\n\n+/).filter((x) => x.trim()).length));
