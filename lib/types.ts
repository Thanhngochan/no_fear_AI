// Chủ đề cố định của bài viết (cột posts.category trong database).
// Thêm/bớt chủ đề: sửa cả danh sách này, lib/validation.ts và CHECK trong supabase/schema.sql.
export const CATEGORY_KEYS = ["ai-basics", "ai-learning", "research", "reviews", "security"] as const;
export type Category = (typeof CATEGORY_KEYS)[number];

export const CATEGORIES: Record<Category, string> = {
  "ai-basics": "AI basics",
  "ai-learning": "AI for learning",
  research: "Research methods",
  reviews: "Book & paper reviews",
  security: "Security",
};

export const CATEGORY_BLURBS: Record<Category, string> = {
  "ai-basics": "What AI is, how the tools work, and the words you keep hearing, explained without the hype.",
  "ai-learning": "Using AI to study, take notes and practise, without letting it do the thinking for you.",
  research: "Finding sources, reading papers, checking claims and writing them up honestly.",
  reviews: "Honest notes on books and papers: the big idea, what held up, and who should read it.",
  security: "Fraud, scams and online threats from a defender's point of view.",
};

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORY_KEYS as readonly string[]).includes(value);
}

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: Category;
  tags: string[];
  rating: number | null;
  read_mins: number;
  created_at: string;
};

// Bài viết trong danh sách (trang chủ, chủ đề, tag): không kèm nội dung đầy đủ
export type PostSummary = Omit<Post, "body">;

export type Comment = {
  id: number;
  body: string;
  created_at: string;
  user_id: string;
  is_hidden: boolean;
  author: string;
};

// ----- Forum -----
export type Topic = "study" | "ai" | "books" | "security" | "other";

export const TOPICS: Record<Topic, string> = {
  study: "Study help",
  ai: "AI tools",
  books: "Books",
  security: "Security",
  other: "Other",
};

export type Thread = {
  id: number;
  topic: Topic;
  title: string;
  body: string;
  user_id: string;
  author: string;
  is_hidden: boolean;
  created_at: string;
  reply_count: number;
};

// Chủ đề trong danh sách Forum: không kèm nội dung đầy đủ
export type ThreadSummary = Omit<Thread, "body">;

// Một trang của danh sách dài (phân trang)
export type Page<T> = { items: T[]; hasMore: boolean };

export type Reply = {
  id: number;
  body: string;
  user_id: string;
  author: string;
  is_hidden: boolean;
  created_at: string;
};

// ----- Library: tài liệu gốc -----
export const LIBRARY_KINDS = ["paper", "book", "pdf", "article"] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];

export const LIBRARY_KIND_LABELS: Record<LibraryKind, string> = {
  paper: "Paper",
  book: "Book",
  pdf: "PDF",
  article: "Article",
};

export function isLibraryKind(value: unknown): value is LibraryKind {
  return typeof value === "string" && (LIBRARY_KINDS as readonly string[]).includes(value);
}

export type LibraryItem = {
  id: number;
  kind: LibraryKind;
  title: string;
  authors: string;
  year: number | null;
  url: string | null;
  category: Category | null;
  tags: string[];
  summary: string;
  commentary: string;
  created_at: string;
};
