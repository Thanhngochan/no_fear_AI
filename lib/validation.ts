// Kiểm tra dữ liệu ở SERVER bằng Zod. Không bao giờ tin dữ liệu từ trình duyệt:
// kẻ xấu có thể gửi request thẳng mà không qua form của chị.
import { z } from "zod";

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
const TOPIC_KEYS = ["study", "ai", "books", "security", "other"] as const;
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
  category: z.enum(["books", "ai", "security"], "Pick a category."),
  rating: z.union([z.literal(""), z.coerce.number().int().min(1).max(5)]).optional(),
  published: z.boolean(),
});

export const contentKindSchema = z.enum(["comment", "thread", "reply"]);
