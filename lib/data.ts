// Mọi chỗ lấy dữ liệu đều đi qua file này.
// Có Supabase => đọc database (RLS tự lọc bài chưa xuất bản).
// Chưa có    => dùng dữ liệu mẫu để chị xem giao diện trước.
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { MOCK_POSTS } from "@/lib/mock-posts";
import type { Category, Comment, Post } from "@/lib/types";

const POST_COLUMNS = "id, slug, title, excerpt, body, category, rating, read_mins, created_at";

export async function getPosts(category?: Category): Promise<Post[]> {
  if (!isSupabaseConfigured) {
    return MOCK_POSTS.filter((p) => !category || p.category === category).sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
  }
  const supabase = await createClient();
  let query = supabase.from("posts").select(POST_COLUMNS).order("created_at", { ascending: false });
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) throw new Error("Could not load posts");
  return data as Post[];
}

export async function getPost(slug: string): Promise<Post | null> {
  if (!isSupabaseConfigured) return MOCK_POSTS.find((p) => p.slug === slug) ?? null;
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(POST_COLUMNS).eq("slug", slug).maybeSingle();
  return (data as Post | null) ?? null;
}

export async function getComments(postId: string): Promise<Comment[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  // Chỉ chọn đúng cột cần dùng; tên tác giả lấy từ bảng profiles
  const { data, error } = await supabase
    .from("comments")
    .select("id, body, created_at, user_id, is_hidden, profiles(display_name)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data.map((c) => {
    const profile = c.profiles as { display_name: string } | { display_name: string }[] | null;
    const name = Array.isArray(profile) ? profile[0]?.display_name : profile?.display_name;
    return {
      id: c.id as number,
      body: c.body as string,
      created_at: c.created_at as string,
      user_id: c.user_id as string,
      is_hidden: c.is_hidden as boolean,
      author: name ?? "Reader",
    };
  });
}

// Người đang đăng nhập (hoặc null). getUser() hỏi lại Supabase nên đáng tin cậy.
export async function getCurrentUser() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: profile }, { data: isAdmin }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.rpc("is_admin"),
  ]);
  return { id: user.id, name: profile?.display_name ?? "Reader", isAdmin: isAdmin === true };
}
