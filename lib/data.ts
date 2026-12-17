// Mọi chỗ lấy dữ liệu đều đi qua file này.
// Có Supabase => đọc database (RLS tự lọc bài chưa xuất bản).
// Chưa có    => dùng dữ liệu mẫu để xem giao diện trước.
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { MOCK_POSTS } from "@/lib/mock-posts";
import { MOCK_LIBRARY } from "@/lib/mock-library";
import type { Category, Comment, LibraryItem, LibraryKind, Page, Post, PostSummary } from "@/lib/types";

const POST_COLUMNS = "id, slug, title, excerpt, body, category, tags, sources, read_mins, created_at, updated_at";
// Danh sách chỉ cần phần tóm tắt: không tải "body" (mỗi bài có thể tới 50.000 ký tự)
const POST_LIST_COLUMNS = "id, slug, title, excerpt, category, tags, sources, read_mins, created_at, updated_at";

// Số bài mỗi trang ở trang chủ / chủ đề / tag
export const POSTS_PER_PAGE = 24;
// Giới hạn số mục Thư viện tải một lần (Thư viện do admin tự thêm nên còn nhỏ)
const LIBRARY_LIMIT = 100;

// ?page=2 => 2. Giá trị lạ (chữ, số âm, quá lớn) => trang 1
export function parsePage(raw: unknown): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
}

export type PostFilter = { category?: Category; tag?: string; page?: number };

export async function getPosts(filter: PostFilter = {}): Promise<Page<PostSummary>> {
  const { category, tag, page = 1 } = filter;
  const from = (page - 1) * POSTS_PER_PAGE;
  if (!isSupabaseConfigured) {
    const all = MOCK_POSTS.filter(
      (p) => (!category || p.category === category) && (!tag || p.tags.includes(tag)),
    ).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { items: all.slice(from, from + POSTS_PER_PAGE), hasMore: all.length > from + POSTS_PER_PAGE };
  }
  const supabase = await createClient();
  // Lấy thừa 1 bài để biết còn trang sau hay không
  let query = supabase
    .from("posts")
    .select(POST_LIST_COLUMNS)
    .order("created_at", { ascending: false })
    .range(from, from + POSTS_PER_PAGE);
  if (category) query = query.eq("category", category);
  if (tag) query = query.contains("tags", [tag]);
  const { data, error } = await query;
  if (error) throw new Error("Could not load posts");
  const rows = data as PostSummary[];
  return { items: rows.slice(0, POSTS_PER_PAGE), hasMore: rows.length > POSTS_PER_PAGE };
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
  let query = supabase
    .from("library_items")
    .select(LIBRARY_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(LIBRARY_LIMIT);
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

// Số bài / mục thư viện / chủ đề Forum đang hiện công khai.
// Dùng để ẩn những mục còn trống (thanh menu, trang chủ), tránh người mới thấy toàn "0".
export type SiteCounts = { posts: number; library: number; threads: number };

// cache(): layout và trang gọi cùng lúc thì chỉ đếm một lần cho mỗi request
export const getSiteCounts = cache(async (): Promise<SiteCounts> => {
  if (!isSupabaseConfigured) {
    return { posts: MOCK_POSTS.length, library: MOCK_LIBRARY.length, threads: 1 };
  }
  const supabase = await createClient();
  // head: true => chỉ đếm, không tải dòng nào. Lỗi (bảng chưa có...) => coi như 0.
  const count = async (table: "posts" | "library_items" | "threads") => {
    let q = supabase.from(table).select("id", { count: "exact", head: true });
    // Admin cũng thấy bản nháp qua RLS: chỉ đếm mục đã xuất bản
    if (table !== "threads") q = q.eq("published", true);
    if (table === "threads") q = q.eq("is_hidden", false);
    const { count: n, error } = await q;
    return error ? 0 : (n ?? 0);
  };
  const [posts, library, threads] = await Promise.all([count("posts"), count("library_items"), count("threads")]);
  return { posts, library, threads };
});

// Số bài đã xuất bản theo từng chủ đề: chỉ hiện nút chủ đề nào đã có bài
export async function getPostCategoryCounts(): Promise<Partial<Record<Category, number>>> {
  let rows: { category: string }[];
  if (!isSupabaseConfigured) {
    rows = MOCK_POSTS;
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase.from("posts").select("category").eq("published", true);
    if (error || !data) return {};
    rows = data;
  }
  const counts: Partial<Record<Category, number>> = {};
  for (const r of rows) counts[r.category as Category] = (counts[r.category as Category] ?? 0) + 1;
  return counts;
}

// Dữ liệu cho sitemap.xml: chỉ những gì khách xem được (bài đã xuất bản, chủ đề Forum không bị ẩn)
export async function getSitemapData(): Promise<{
  posts: { slug: string; updated_at: string }[];
  threads: { id: number; created_at: string }[];
}> {
  if (!isSupabaseConfigured) {
    return { posts: MOCK_POSTS.map(({ slug, updated_at }) => ({ slug, updated_at })), threads: [] };
  }
  const supabase = await createClient();
  const [posts, threads] = await Promise.all([
    supabase.from("posts").select("slug, updated_at").eq("published", true).order("updated_at", { ascending: false }).limit(5000),
    supabase.from("threads").select("id, created_at").eq("is_hidden", false).order("created_at", { ascending: false }).limit(5000),
  ]);
  return {
    posts: (posts.data ?? []) as { slug: string; updated_at: string }[],
    threads: (threads.data ?? []) as { id: number; created_at: string }[],
  };
}
