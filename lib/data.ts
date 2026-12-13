// Mọi chỗ lấy dữ liệu đều đi qua file này.
// Có Supabase => đọc database (RLS tự lọc bài chưa xuất bản).
// Chưa có    => dùng dữ liệu mẫu để xem giao diện trước.
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { MOCK_POSTS } from "@/lib/mock-posts";
import { MOCK_LIBRARY } from "@/lib/mock-library";
import type { Category, Comment, LibraryItem, LibraryKind, Post } from "@/lib/types";

const POST_COLUMNS = "id, slug, title, excerpt, body, category, tags, rating, read_mins, created_at";

export type PostFilter = { category?: Category; tag?: string };

export async function getPosts(filter: PostFilter = {}): Promise<Post[]> {
  const { category, tag } = filter;
  if (!isSupabaseConfigured) {
    return MOCK_POSTS.filter(
      (p) => (!category || p.category === category) && (!tag || p.tags.includes(tag)),
    ).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const supabase = await createClient();
  let query = supabase.from("posts").select(POST_COLUMNS).order("created_at", { ascending: false });
  if (category) query = query.eq("category", category);
  if (tag) query = query.contains("tags", [tag]);
  const { data, error } = await query;
  if (error) throw new Error("Could not load posts");
  return data as Post[];
}

// Đếm số bài + mục thư viện theo từng tag và từng chủ đề (blog nhỏ => đếm ngay trong code)
export async function getTagCounts(): Promise<{ tags: [string, number][]; categories: Partial<Record<Category, number>> }> {
  let rows: { category: string | null; tags: string[] }[];
  if (!isSupabaseConfigured) {
    rows = [...MOCK_POSTS, ...MOCK_LIBRARY];
  } else {
    const supabase = await createClient();
    const [posts, library] = await Promise.all([
      supabase.from("posts").select("category, tags"),
      supabase.from("library_items").select("category, tags"),
    ]);
    rows = [...(posts.data ?? []), ...(library.data ?? [])] as typeof rows;
  }
  const tags = new Map<string, number>();
  const categories: Partial<Record<Category, number>> = {};
  for (const r of rows) {
    for (const t of r.tags ?? []) tags.set(t, (tags.get(t) ?? 0) + 1);
    if (r.category) categories[r.category as Category] = (categories[r.category as Category] ?? 0) + 1;
  }
  return {
    tags: [...tags.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    categories,
  };
}

const LIBRARY_COLUMNS = "id, kind, title, authors, year, url, category, tags, summary, commentary, created_at";

export type LibraryFilter = { kind?: LibraryKind; category?: Category; tag?: string };

export async function getLibraryItems(filter: LibraryFilter = {}): Promise<LibraryItem[]> {
  const { kind, category, tag } = filter;
  if (!isSupabaseConfigured) {
    return MOCK_LIBRARY.filter(
      (i) =>
        (!kind || i.kind === kind) && (!category || i.category === category) && (!tag || i.tags.includes(tag)),
    );
  }
  const supabase = await createClient();
  let query = supabase.from("library_items").select(LIBRARY_COLUMNS).order("created_at", { ascending: false });
  if (kind) query = query.eq("kind", kind);
  if (category) query = query.eq("category", category);
  if (tag) query = query.contains("tags", [tag]);
  const { data, error } = await query;
  // Bảng chưa tạo (chưa chạy migration 004) => trang vẫn hiện, chỉ là trống
  if (error) return [];
  return data as LibraryItem[];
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
