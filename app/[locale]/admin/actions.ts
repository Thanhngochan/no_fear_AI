"use server";
// Server Actions chỉ dành cho admin. Mỗi hàm tự kiểm tra quyền lại từ đầu.
import { redirect } from "next/navigation";
import { getAdminClient } from "@/lib/admin";
import { revalidateBoth } from "@/lib/i18n-action";
import { refreshContent } from "@/lib/supabase/public";
import { contentKindSchema, idSchema, libraryItemSchema, postSchema, translationSchema } from "@/lib/validation";

export type FormState = { ok: boolean; message: string } | null;

// Thời gian đọc ước tính: khoảng 200 từ / phút
function readMinutes(body: string) {
  return Math.max(1, Math.min(120, Math.ceil(body.split(/\s+/).length / 200)));
}

export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Admins only." };

  const parsed = postSchema.safeParse({
    id: formData.get("id") ?? "",
    slug: formData.get("slug"),
    title: formData.get("title"),
    excerpt: formData.get("excerpt") ?? "",
    body: formData.get("body"),
    category: formData.get("category"),
    tags: formData.get("tags") ?? "",
    sources: formData.get("sources") ?? "",
    published: formData.get("published") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid post." };

  const { id, ...rest } = parsed.data;
  const row = { ...rest, read_mins: readMinutes(rest.body) };

  const result = id
    ? await supabase.from("posts").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id).select("id").single()
    : await supabase.from("posts").insert(row).select("id").single();

  if (result.error || !result.data) {
    // 23505 = trùng giá trị unique (slug đã có bài khác dùng)
    if (result.error?.code === "23505") return { ok: false, message: "This slug is already used by another post." };
    // 23514 = vi phạm CHECK (ví dụ: xuất bản khi chưa có nguồn, hoặc chưa chạy migration 006)
    if (result.error?.code === "23514") return { ok: false, message: "The database refused this post. Check the topic and sources." };
    return { ok: false, message: "Could not save. Please try again." };
  }

  refreshContent();
  revalidateBoth("/");
  revalidateBoth(`/posts/${row.slug}`);
  revalidateBoth("/topics", "layout");
  revalidateBoth("/tags", "layout");
  revalidateBoth("/admin");
  if (!id) redirect(`/admin/posts/${result.data.id}?saved=1`);
  return { ok: true, message: row.published ? "Saved and published." : "Saved as draft." };
}

// Bản tiếng Việt của một bài (bảng post_translations). Lưu lại là ghi đè bản cũ.
export async function saveTranslation(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Admins only." };

  const parsed = translationSchema.safeParse({
    postId: formData.get("postId"),
    title: formData.get("title") ?? "",
    excerpt: formData.get("excerpt") ?? "",
    body: formData.get("body") ?? "",
    published: formData.get("published") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid translation." };

  const { postId, ...rest } = parsed.data;
  const { error } = await supabase
    .from("post_translations")
    .upsert({ post_id: postId, locale: "vi", ...rest, updated_at: new Date().toISOString() });
  if (error) {
    // PGRST205 = chưa có bảng này trong database
    return {
      ok: false,
      message:
        error.code === "PGRST205"
          ? "Run supabase/migrations/008_post_translations.sql first, then try again."
          : "Could not save. Please try again.",
    };
  }
  refreshContent();
  revalidateBoth("/", "layout");
  return { ok: true, message: rest.published ? "Vietnamese version saved and published." : "Vietnamese version saved as draft." };
}

export async function deletePost(formData: FormData) {
  const supabase = await getAdminClient();
  const id = formData.get("id");
  if (!supabase || typeof id !== "string") return;
  await supabase.from("posts").delete().eq("id", id);
  refreshContent();
  revalidateBoth("/");
  revalidateBoth("/admin");
  redirect("/admin");
}

const TABLE = { comment: "comments", thread: "threads", reply: "replies" } as const;
const REPORT_COLUMN = { comment: "comment_id", thread: "thread_id", reply: "reply_id" } as const;

function parseItem(formData: FormData) {
  const kind = contentKindSchema.safeParse(formData.get("kind"));
  const id = idSchema.safeParse(formData.get("id"));
  return kind.success && id.success ? { kind: kind.data, id: id.data } : null;
}

// Ẩn hoặc hiện lại một bình luận / chủ đề / câu trả lời
export async function setHidden(formData: FormData) {
  const supabase = await getAdminClient();
  const item = parseItem(formData);
  if (!supabase || !item) return;
  await supabase.from(TABLE[item.kind]).update({ is_hidden: formData.get("hidden") === "true" }).eq("id", item.id);
  revalidateBoth("/admin/reports");
  revalidateBoth("/forum", "layout");
  revalidateBoth("/posts", "layout");
}

export async function deleteItem(formData: FormData) {
  const supabase = await getAdminClient();
  const item = parseItem(formData);
  if (!supabase || !item) return;
  await supabase.from(TABLE[item.kind]).delete().eq("id", item.id);
  revalidateBoth("/admin/reports");
  revalidateBoth("/forum", "layout");
  revalidateBoth("/posts", "layout");
}

// Bỏ qua báo cáo (nội dung không vi phạm): xoá các báo cáo, giữ nội dung
export async function dismissReports(formData: FormData) {
  const supabase = await getAdminClient();
  const item = parseItem(formData);
  if (!supabase || !item) return;
  await supabase.from("reports").delete().eq(REPORT_COLUMN[item.kind], item.id);
  revalidateBoth("/admin/reports");
}

// ----- Thư viện -----
function revalidateLibrary() {
  refreshContent();
  revalidateBoth("/library");
  revalidateBoth("/topics", "layout");
  revalidateBoth("/tags", "layout");
  revalidateBoth("/admin/library", "layout");
}

export async function saveLibraryItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, message: "Admins only." };

  const parsed = libraryItemSchema.safeParse({
    id: formData.get("id") ?? "",
    kind: formData.get("kind"),
    title: formData.get("title"),
    authors: formData.get("authors") ?? "",
    year: formData.get("year") ?? "",
    url: String(formData.get("url") ?? "").trim(),
    category: formData.get("category") ?? "",
    tags: formData.get("tags") ?? "",
    summary: formData.get("summary") ?? "",
    commentary: formData.get("commentary") ?? "",
    published: formData.get("published") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid item." };

  const { id, year, url, category, ...rest } = parsed.data;
  const row = {
    ...rest,
    year: year === "" ? null : year,
    url: url === "" ? null : url,
    category: category === "" ? null : category,
  };

  const result = id
    ? await supabase
        .from("library_items")
        .update({ ...row, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .single()
    : await supabase.from("library_items").insert(row).select("id").single();

  if (result.error || !result.data) return { ok: false, message: "Could not save. Please try again." };

  revalidateLibrary();
  if (!id) redirect(`/admin/library/${result.data.id}?saved=1`);
  return { ok: true, message: row.published ? "Saved and published." : "Saved as draft." };
}

export async function deleteLibraryItem(formData: FormData) {
  const supabase = await getAdminClient();
  const id = idSchema.safeParse(formData.get("id"));
  if (!supabase || !id.success) return;
  await supabase.from("library_items").delete().eq("id", id.data);
  revalidateLibrary();
  redirect("/admin/library");
}
