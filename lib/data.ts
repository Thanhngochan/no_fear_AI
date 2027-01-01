// Mọi chỗ lấy dữ liệu đều đi qua file này.
// Có Supabase => đọc database (RLS tự lọc bài chưa xuất bản). Nội dung công khai đọc qua publicClient() (có nhớ sẵn).
// Chưa có    => dùng dữ liệu mẫu để xem giao diện trước.
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient, hasSession } from "@/lib/supabase/server";
import { publicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";
import type { Locale } from "@/lib/i18n";
import { FEATURED_SLUGS, HIDDEN_SLUGS, isHiddenPost } from "@/lib/featured";
import { MOCK_POSTS, MOCK_TRANSLATIONS } from "@/lib/mock-posts";
import { MOCK_LIBRARY } from "@/lib/mock-library";
import type { Category, Comment, LibraryItem, LibraryKind, Page, Post, PostSummary } from "@/lib/types";

const POST_COLUMNS = "id, slug, title, excerpt, body, category, tags, sources, read_mins, created_at, updated_at";
// Danh sách chỉ cần phần tóm tắt: không tải "body" (mỗi bài có thể tới 50.000 ký tự)
const POST_LIST_COLUMNS = "id, slug, title, excerpt, category, tags, sources, read_mins, created_at, updated_at";

// Danh sách slug bị ẩn, viết theo cú pháp của PostgREST cho .not("slug", "in", ...)
const HIDDEN_LIST = `(${HIDDEN_SLUGS.join(",")})`;

// Số bài mỗi trang ở trang chủ / chủ đề / tag
export const POSTS_PER_PAGE = 24;
// Giới hạn số mục Thư viện tải một lần (Thư viện do admin tự thêm nên còn nhỏ)
const LIBRARY_LIMIT = 100;

// ?page=2 => 2. Giá trị lạ (chữ, số âm, quá lớn) => trang 1
export function parsePage(raw: unknown): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
}

// ----- Bản tiếng Việt của bài viết (bảng post_translations, migration 008) -----
// Bản dịch nằm ở bảng riêng và được lấy bằng câu hỏi riêng: bảng chưa có, hoặc bài chưa dịch,
// thì trang vẫn chạy và hiện bản tiếng Anh. RLS chỉ cho khách thấy bản dịch đã đăng.
export type Translation = { post_id: string; title: string; excerpt: string; body?: string; published: boolean };

async function getTranslations(postIds: string[], columns: string, db?: SupabaseClient): Promise<Map<string, Translation>> {
  if (!postIds.length) return new Map();
  if (!isSupabaseConfigured) {
    return new Map(MOCK_TRANSLATIONS.filter((t) => postIds.includes(t.post_id)).map((t) => [t.post_id, t]));
  }
  const supabase = db ?? publicClient();
  const { data, error } = await supabase
    .from("post_translations")
    .select(columns)
    .eq("locale", "vi")
    .in("post_id", postIds);
  if (error || !data) return new Map();
  return new Map((data as unknown as Translation[]).map((t) => [t.post_id, t]));
}

// Thay tên, tóm tắt (và nội dung) bằng bản dịch nếu có
function translated<T extends PostSummary>(post: T, t: Translation | undefined): T {
  if (!t) return post;
  return {
    ...post,
    title: t.title,
    excerpt: t.excerpt,
    ...(t.body ? { body: t.body } : {}),
    translation: t.published ? "vi" : "draft",
  };
}

async function inLocale(posts: PostSummary[], locale: Locale): Promise<PostSummary[]> {
  if (locale === "en") return posts;
  const found = await getTranslations(posts.map((p) => p.id), "post_id, title, excerpt, published");
  return posts.map((p) => translated(p, found.get(p.id)));
}

export type PostFilter = { category?: Category; tag?: string; page?: number; locale?: Locale };

// Dùng cho mọi trang danh sách, nên bỏ các bài đã ẩn (HIDDEN_SLUGS trong lib/featured.ts)
export async function getPosts(filter: PostFilter = {}): Promise<Page<PostSummary>> {
  const { category, tag, page = 1, locale = "en" } = filter;
  const from = (page - 1) * POSTS_PER_PAGE;
  if (!isSupabaseConfigured) {
    const all = MOCK_POSTS.filter(
      (p) => !isHiddenPost(p.slug) && (!category || p.category === category) && (!tag || p.tags.includes(tag)),
    ).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { items: await inLocale(all.slice(from, from + POSTS_PER_PAGE), locale), hasMore: all.length > from + POSTS_PER_PAGE };
  }
  const supabase = publicClient();
  // Lấy thừa 1 bài để biết còn trang sau hay không
  let query = supabase
    .from("posts")
    .select(POST_LIST_COLUMNS)
    .not("slug", "in", HIDDEN_LIST)
    .order("created_at", { ascending: false })
    .range(from, from + POSTS_PER_PAGE);
  if (category) query = query.eq("category", category);
  if (tag) query = query.contains("tags", [tag]);
  const { data, error } = await query;
  if (error) throw new Error("Could not load posts");
  const rows = data as PostSummary[];
  return { items: await inLocale(rows.slice(0, POSTS_PER_PAGE), locale), hasMore: rows.length > POSTS_PER_PAGE };
}

// Bài nổi bật, đúng thứ tự trong lib/featured.ts. Chưa đăng bài nào trong danh sách => lấy bài mới nhất.
export async function getFeaturedPosts(limit: number, locale: Locale): Promise<PostSummary[]> {
  let rows: PostSummary[];
  if (!isSupabaseConfigured) {
    rows = MOCK_POSTS.filter((p) => FEATURED_SLUGS.includes(p.slug));
  } else {
    const supabase = publicClient();
    // Admin thấy cả bản nháp qua RLS: chỉ lấy bài đã đăng
    const { data, error } = await supabase
      .from("posts")
      .select(POST_LIST_COLUMNS)
      .in("slug", FEATURED_SLUGS)
      .eq("published", true);
    if (error) throw new Error("Could not load posts");
    rows = data as PostSummary[];
  }
  if (!rows.length) return (await getPosts({ locale })).items.slice(0, limit);
  rows.sort((a, b) => FEATURED_SLUGS.indexOf(a.slug) - FEATURED_SLUGS.indexOf(b.slug));
  return inLocale(rows.slice(0, limit), locale);
}

// Đếm số bài đang hiện + mục thư viện theo từng tag và từng chủ đề (blog nhỏ => đếm ngay trong code)
export async function getTagCounts(): Promise<{ tags: [string, number][]; categories: Partial<Record<Category, number>> }> {
  let rows: { category: string | null; tags: string[] }[];
  if (!isSupabaseConfigured) {
    rows = [...MOCK_POSTS.filter((p) => !isHiddenPost(p.slug)), ...MOCK_LIBRARY];
  } else {
    const supabase = publicClient();
    const [posts, library] = await Promise.all([
      supabase.from("posts").select("category, tags").eq("published", true).not("slug", "in", HIDDEN_LIST),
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
  const supabase = publicClient();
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

// cache(): thẻ meta và nội dung trang cùng cần bài này, chỉ hỏi database một lần
export const getPost = cache(async (slug: string, locale: Locale = "en"): Promise<Post | null> => {
  let post: Post | null;
  // Người đã đăng nhập đọc thẳng database, để admin xem được bài nháp và bản dịch nháp
  const db = isSupabaseConfigured && (await hasSession()) ? await createClient() : undefined;
  if (!isSupabaseConfigured) {
    post = MOCK_POSTS.find((p) => p.slug === slug) ?? null;
  } else {
    const supabase = db ?? publicClient();
    const { data } = await supabase.from("posts").select(POST_COLUMNS).eq("slug", slug).maybeSingle();
    post = (data as Post | null) ?? null;
  }
  if (!post) return null;
  const columns = locale === "vi" ? "post_id, title, excerpt, body, published" : "post_id, published";
  const t = (await getTranslations([post.id], columns, db)).get(post.id);
  const languages: Locale[] = t?.published ? ["en", "vi"] : ["en"];
  return { ...(locale === "vi" ? translated(post, t) : post), languages };
});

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
// cache(): menu và phần bình luận cùng cần thì chỉ hỏi một lần
export const getCurrentUser = cache(async () => {
  if (!isSupabaseConfigured || !(await hasSession())) return null;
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
});

// Số bài / mục thư viện / chủ đề Forum đang hiện công khai.
// Dùng để ẩn những mục còn trống (thanh menu, trang chủ), tránh người mới thấy toàn "0".
export type SiteCounts = { posts: number; library: number; threads: number };

// cache(): layout và trang gọi cùng lúc thì chỉ đếm một lần cho mỗi request
export const getSiteCounts = cache(async (): Promise<SiteCounts> => {
  if (!isSupabaseConfigured) {
    return { posts: MOCK_POSTS.length, library: MOCK_LIBRARY.length, threads: 1 };
  }
  const supabase = publicClient();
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

// Số bài đang hiện theo từng chủ đề (không tính bài đã ẩn): chỉ hiện nút chủ đề nào còn bài
export async function getPostCategoryCounts(): Promise<Partial<Record<Category, number>>> {
  let rows: { category: string }[];
  if (!isSupabaseConfigured) {
    rows = MOCK_POSTS.filter((p) => !isHiddenPost(p.slug));
  } else {
    const supabase = publicClient();
    const { data, error } = await supabase
      .from("posts")
      .select("category")
      .eq("published", true)
      .not("slug", "in", HIDDEN_LIST);
    if (error || !data) return {};
    rows = data;
  }
  const counts: Partial<Record<Category, number>> = {};
  for (const r of rows) counts[r.category as Category] = (counts[r.category as Category] ?? 0) + 1;
  return counts;
}

// Dữ liệu cho sitemap.xml: chỉ những gì muốn Google tìm thấy (bài đã xuất bản và không ẩn, chủ đề Forum không bị ẩn)
export async function getSitemapData(): Promise<{
  posts: { slug: string; updated_at: string; vietnamese: boolean }[];
  threads: { id: number; created_at: string }[];
}> {
  if (!isSupabaseConfigured) {
    return { posts: MOCK_POSTS.filter((p) => !isHiddenPost(p.slug)).map(({ id, slug, updated_at }) => ({
        slug,
        updated_at,
        vietnamese: MOCK_TRANSLATIONS.some((t) => t.post_id === id && t.published),
      })), threads: [] };
  }
  const supabase = publicClient();
  const [posts, threads, translations] = await Promise.all([
    supabase.from("posts").select("id, slug, updated_at").eq("published", true).not("slug", "in", HIDDEN_LIST).order("updated_at", { ascending: false }).limit(5000),
    supabase.from("threads").select("id, created_at").eq("is_hidden", false).order("created_at", { ascending: false }).limit(5000),
    supabase.from("post_translations").select("post_id").eq("locale", "vi").eq("published", true).limit(5000),
  ]);
  const vietnamese = new Set((translations.data ?? []).map((t) => t.post_id as string));
  return {
    posts: ((posts.data ?? []) as { id: string; slug: string; updated_at: string }[]).map((p) => ({
      slug: p.slug,
      updated_at: p.updated_at,
      vietnamese: vietnamese.has(p.id),
    })),
    threads: (threads.data ?? []) as { id: number; created_at: string }[],
  };
}
