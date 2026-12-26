// Kiểm tra dữ liệu ở SERVER bằng Zod. Không bao giờ tin dữ liệu từ trình duyệt:
// kẻ xấu có thể gửi request thẳng mà không qua form.
import { z } from "zod";
import type { Locale } from "@/lib/i18n";
import { CATEGORY_KEYS, LIBRARY_KINDS, TOPIC_KEYS } from "@/lib/types";

export const COMMENT_MAX = 1000;

export const commentSchema = z.object({
  postId: z.uuid(),
  slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
  body: z
    .string()
    .trim()
    .min(2, "Comment is too short.")
    .max(COMMENT_MAX, `Comment is too long (max ${COMMENT_MAX} characters).`)
    .refine((t) => (t.match(/https?:\/\//g) ?? []).length <= 2, {
      message: "Max 2 links per comment.",
    }),
});

export const commentIdSchema = z.object({
  commentId: z.coerce.number().int().positive(),
  slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
});

export const emailSchema = z.email("Enter a valid email.").max(254);

// ----- Forum -----
const countLinks = (t: string) => (t.match(/https?:\/\//g) ?? []).length;

export const threadSchema = z.object({
  topic: z.enum(TOPIC_KEYS, "Pick a topic."),
  title: z.string().trim().min(5, "Title must be at least 5 characters.").max(120, "Title is too long (max 120)."),
  body: z
    .string()
    .trim()
    .min(10, "Please write a little more (at least 10 characters).")
    .max(5000, "Post is too long (max 5000 characters).")
    .refine((t) => countLinks(t) <= 3, { message: "Max 3 links per post." }),
});

export const REPLY_MAX = 2000;

export const replySchema = z.object({
  threadId: z.coerce.number().int().positive(),
  body: z
    .string()
    .trim()
    .min(2, "Reply is too short.")
    .max(REPLY_MAX, `Reply is too long (max ${REPLY_MAX} characters).`)
    .refine((t) => countLinks(t) <= 2, { message: "Max 2 links per reply." }),
});

export const idSchema = z.coerce.number().int().positive();

// ----- Tag -----
// Một tag: chữ thường, số, gạch nối, tối đa 30 ký tự (giống CHECK trong database)
export const TAG_MAX = 8;
export const tagSchema = z
  .string()
  .max(30)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

// Ô nhập tag trong admin: "Machine Learning, papers" -> ["machine-learning", "papers"]
export function normalizeTag(raw: string) {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const tagsInputSchema = z
  .string()
  .max(400)
  .transform((text) => [...new Set(text.split(",").map(normalizeTag).filter(Boolean))])
  .pipe(
    z
      .array(tagSchema, "Tags: letters, numbers and dashes only, max 30 characters each.")
      .max(TAG_MAX, `Max ${TAG_MAX} tags.`),
  );

// ----- Nguồn của bài viết -----
// Ô "Sources" trong admin: mỗi dòng một nguồn, dạng "Tên nguồn | https://link" (hoặc chỉ link).
export const SOURCES_MAX = 20;
const sourceUrl = z
  .httpUrl("Each source needs a link that starts with https:// or http://")
  .max(500, "Source link is too long (max 500).")
  .refine((v) => !/\s/.test(v), "Source link cannot contain spaces.");

export const sourcesInputSchema = z
  .string()
  .max(12000)
  .transform((text) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const cut = line.lastIndexOf("|");
        const title = (cut === -1 ? "" : line.slice(0, cut)).trim();
        const url = (cut === -1 ? line : line.slice(cut + 1)).trim();
        return { title, url };
      }),
  )
  .pipe(
    z
      .array(
        z.object({
          title: z.string().max(200, "Source title is too long (max 200)."),
          url: sourceUrl,
        }),
      )
      .max(SOURCES_MAX, `Max ${SOURCES_MAX} sources.`),
  )
  // Không ghi tên => dùng tên miền làm tên nguồn
  .transform((list) => list.map((s) => ({ title: s.title || new URL(s.url).hostname, url: s.url })));

// ----- Admin: viết / sửa bài -----
export const postSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]).optional(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: only a-z, 0-9 and dashes, e.g. my-first-review.")
    .max(80),
  title: z.string().trim().min(3, "Title is too short.").max(140, "Title is too long (max 140)."),
  excerpt: z.string().trim().max(300, "Excerpt is too long (max 300)."),
  body: z.string().trim().min(1, "Write something first.").max(50000, "Post is too long."),
  category: z.enum(CATEGORY_KEYS, "Pick a topic."),
  tags: tagsInputSchema,
  sources: sourcesInputSchema,
  published: z.boolean(),
})
  // Cam kết của trang: bài đã xuất bản luôn có ít nhất một nguồn (database cũng kiểm tra điều này)
  .refine((p) => !p.published || p.sources.length > 0, {
    message: "Add at least one source before publishing.",
  });

export const contentKindSchema = z.enum(["comment", "thread", "reply"]);

// ----- Admin: thư viện -----
const optionalText = (max: number, message: string) => z.string().trim().max(max, message);

export const libraryItemSchema = z.object({
  id: z.union([z.coerce.number().int().positive(), z.literal("")]).optional(),
  kind: z.enum(LIBRARY_KINDS, "Pick a type."),
  title: z.string().trim().min(2, "Title is too short.").max(200, "Title is too long (max 200)."),
  authors: optionalText(200, "Authors: max 200 characters."),
  year: z.union([z.literal(""), z.coerce.number().int().min(1500, "Check the year.").max(2100, "Check the year.")]),
  // Chỉ nhận link http(s), không nhận javascript:, data: ...
  url: z.union([
    z.literal(""),
    z
      .httpUrl("Link must start with https:// or http://")
      .max(500, "Link is too long (max 500).")
      .refine((v) => !/\s/.test(v), "Link cannot contain spaces."),
  ]),
  category: z.union([z.literal(""), z.enum(CATEGORY_KEYS)]),
  tags: tagsInputSchema,
  summary: optionalText(3000, "Summary is too long (max 3000)."),
  commentary: optionalText(3000, "Commentary is too long (max 3000)."),
  published: z.boolean(),
});

// ----- Câu báo lỗi bằng tiếng Việt -----
// Zod trả về câu tiếng Anh ở trên; trang tiếng Việt đổi sang câu tương ứng ở đây.
// Chỉ cần các form dành cho người đọc (form admin giữ tiếng Anh). lib/validation.test.ts kiểm tra không thiếu câu nào.
const MESSAGES_VI: Record<string, string> = {
  "Comment is too short.": "Bình luận ngắn quá.",
  [`Comment is too long (max ${COMMENT_MAX} characters).`]: `Bình luận dài quá (tối đa ${COMMENT_MAX} ký tự).`,
  "Max 2 links per comment.": "Mỗi bình luận tối đa 2 link.",
  "Pick a topic.": "Bạn chọn một chủ đề nhé.",
  "Title must be at least 5 characters.": "Tiêu đề cần ít nhất 5 ký tự.",
  "Title is too long (max 120).": "Tiêu đề dài quá (tối đa 120 ký tự).",
  "Please write a little more (at least 10 characters).": "Bạn viết thêm một chút nhé (ít nhất 10 ký tự).",
  "Post is too long (max 5000 characters).": "Bài dài quá (tối đa 5000 ký tự).",
  "Max 3 links per post.": "Mỗi bài tối đa 3 link.",
  "Reply is too short.": "Trả lời ngắn quá.",
  [`Reply is too long (max ${REPLY_MAX} characters).`]: `Trả lời dài quá (tối đa ${REPLY_MAX} ký tự).`,
  "Max 2 links per reply.": "Mỗi trả lời tối đa 2 link.",
};

// Câu lỗi đầu tiên của Zod, theo ngôn ngữ của trang
export function validationMessage(error: z.ZodError, locale: Locale): string {
  const message = error.issues[0]?.message;
  if (locale === "vi") return (message && MESSAGES_VI[message]) || "Nội dung chưa hợp lệ. Bạn xem lại nhé.";
  return message ?? "Please check what you entered.";
}

// ----- Admin: bản tiếng Việt của bài -----
export const translationSchema = z
  .object({
    postId: z.uuid(),
    title: z.string().trim().max(200, "Title is too long (max 200)."),
    excerpt: z.string().trim().max(400, "Excerpt is too long (max 400)."),
    body: z.string().trim().max(60000, "Translation is too long."),
    published: z.boolean(),
  })
  .refine((t) => t.title.length >= 3 && t.body.length > 0, { message: "Add a Vietnamese title and text first." });
