// Lấy dữ liệu Forum. Có Supabase => database (RLS tự ẩn bài bị báo cáo).
// Chưa có => dữ liệu mẫu trong lib/mock-forum.ts.
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { env, isSupabaseConfigured } from "@/lib/env";
import { MOCK_REPLIES, MOCK_THREADS } from "@/lib/mock-forum";
import type { Page, Reply, Thread, ThreadSummary, Topic } from "@/lib/types";

// Diễn đàn đang ẩn (env.forumOpen = false) thì chỉ admin còn xem và viết được
export async function canUseForum(): Promise<boolean> {
  return env.forumOpen || (await getCurrentUser())?.isAdmin === true;
}

// Đặt ở đầu mỗi trang trong /forum: khách mở link cũ sẽ thấy trang 404
export async function requireForum(): Promise<void> {
  if (!(await canUseForum())) notFound();
}

// Supabase trả tên tác giả dạng object hoặc mảng tuỳ quan hệ: gom về 1 chuỗi
function authorName(profile: unknown): string {
  const p = Array.isArray(profile) ? profile[0] : profile;
  return (p as { display_name?: string } | null)?.display_name ?? "Reader";
}

// Số chủ đề mỗi trang ở /forum
export const THREADS_PER_PAGE = 30;

export async function getThreads(topic?: Topic, page = 1): Promise<Page<ThreadSummary>> {
  const from = (page - 1) * THREADS_PER_PAGE;
  if (!isSupabaseConfigured) {
    const all = MOCK_THREADS.filter((t) => !topic || t.topic === topic);
    return { items: all.slice(from, from + THREADS_PER_PAGE), hasMore: all.length > from + THREADS_PER_PAGE };
  }
  const supabase = await createClient();
  // Danh sách không cần nội dung chủ đề (body). Lấy thừa 1 dòng để biết còn trang sau.
  let query = supabase
    .from("threads")
    .select("id, topic, title, user_id, is_hidden, created_at, profiles(display_name), replies(count)")
    .order("created_at", { ascending: false })
    .range(from, from + THREADS_PER_PAGE);
  if (topic) query = query.eq("topic", topic);
  const { data, error } = await query;
  if (error || !data) return { items: [], hasMore: false };
  const items = data.slice(0, THREADS_PER_PAGE).map((t) => ({
    id: t.id as number,
    topic: t.topic as Topic,
    title: t.title as string,
    user_id: t.user_id as string,
    is_hidden: t.is_hidden as boolean,
    created_at: t.created_at as string,
    author: authorName(t.profiles),
    reply_count: (t.replies as { count: number }[] | null)?.[0]?.count ?? 0,
  }));
  return { items, hasMore: data.length > THREADS_PER_PAGE };
}

export async function getThread(id: number): Promise<Thread | null> {
  if (!isSupabaseConfigured) return MOCK_THREADS.find((t) => t.id === id) ?? null;
  const supabase = await createClient();
  const { data: t } = await supabase
    .from("threads")
    .select("id, topic, title, body, user_id, is_hidden, created_at, profiles(display_name)")
    .eq("id", id)
    .maybeSingle();
  if (!t) return null;
  return {
    id: t.id as number,
    topic: t.topic as Topic,
    title: t.title as string,
    body: t.body as string,
    user_id: t.user_id as string,
    is_hidden: t.is_hidden as boolean,
    created_at: t.created_at as string,
    author: authorName(t.profiles),
    reply_count: 0,
  };
}

export async function getReplies(threadId: number): Promise<Reply[]> {
  if (!isSupabaseConfigured) return MOCK_REPLIES[threadId] ?? [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("replies")
    .select("id, body, user_id, is_hidden, created_at, profiles(display_name)")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id as number,
    body: r.body as string,
    user_id: r.user_id as string,
    is_hidden: r.is_hidden as boolean,
    created_at: r.created_at as string,
    author: authorName(r.profiles),
  }));
}
