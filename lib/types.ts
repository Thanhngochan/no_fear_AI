import type { Locale } from "@/lib/i18n";

// Chủ đề cố định của bài viết (cột posts.category trong database).
// Mọi chủ đề phục vụ một mục tiêu: giúp người đi làm và sinh viên dùng AI với nguồn rõ ràng, bớt hoang mang.
// Thêm/bớt chủ đề: sửa cả danh sách này, lib/validation.ts và CHECK trong supabase/schema.sql.
export const CATEGORY_KEYS = ["ai-basics", "ai-learning", "ai-work", "research", "security"] as const;
export type Category = (typeof CATEGORY_KEYS)[number];

export const CATEGORIES: Record<Category, string> = {
  "ai-basics": "AI basics",
  "ai-learning": "AI for study",
  "ai-work": "AI at work",
  research: "Checking sources",
  security: "AI scams & safety",
};

export const CATEGORY_BLURBS: Record<Category, string> = {
  "ai-basics": "What AI tools can and can't do, and the words you keep hearing, explained without hype or fear.",
  "ai-learning": "Using AI to study, take notes and practise, without letting it do the thinking for you.",
  "ai-work": "Practical ways to use AI in everyday office work, and where to stop and check.",
  research: "How to find where a claim comes from, and whether that source was retracted or peer reviewed.",
  security: "Deepfakes, voice clones, AI-powered scams and what is safe to paste into a chatbot.",
};

const CATEGORIES_VI: Record<Category, string> = {
  "ai-basics": "AI căn bản",
  "ai-learning": "AI cho việc học",
  "ai-work": "AI trong công việc",
  research: "Kiểm chứng nguồn",
  security: "Lừa đảo AI & an toàn",
};

const CATEGORY_BLURBS_VI: Record<Category, string> = {
  "ai-basics": "AI làm được gì, không làm được gì, và những từ bạn hay nghe, giải thích không thổi phồng cũng không hù doạ.",
  "ai-learning": "Dùng AI để học, ghi chú và luyện tập mà không để nó nghĩ thay bạn.",
  "ai-work": "Cách dùng AI cho việc văn phòng hằng ngày, và lúc nào cần dừng lại để kiểm tra.",
  research: "Cách tìm xem một thông tin đến từ đâu, nguồn đó có bị rút lại không và đã bình duyệt chưa.",
  security: "Deepfake, giả giọng nói, lừa đảo bằng AI, và những gì có thể dán vào chatbot một cách an toàn.",
};

// Tên chủ đề theo ngôn ngữ của trang
export const categoryNames = (locale: Locale) => (locale === "vi" ? CATEGORIES_VI : CATEGORIES);
export const categoryBlurbs = (locale: Locale) => (locale === "vi" ? CATEGORY_BLURBS_VI : CATEGORY_BLURBS);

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
  sources: Source[];
  read_mins: number;
  created_at: string;
  updated_at: string;
  // Chỉ có ở trang tiếng Việt: "vi" = đã có bản dịch, "draft" = bản dịch còn nháp (chỉ admin thấy),
  // không có gì = chưa dịch, đang hiện bản tiếng Anh
  translation?: "vi" | "draft";
  // Các ngôn ngữ khách đọc được bài này (chỉ có ở trang chi tiết), dùng cho Google
  languages?: Locale[];
};

// Một nguồn trích dẫn trong bài (cột posts.sources, dạng jsonb)
export type Source = { title: string; url: string };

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
// Thêm/bớt chủ đề Forum: sửa cả danh sách này và CHECK của threads.topic trong supabase/schema.sql.
export const TOPIC_KEYS = ["ai", "study", "work", "sources", "security", "other"] as const;
export type Topic = (typeof TOPIC_KEYS)[number];

export const TOPICS: Record<Topic, string> = {
  ai: "AI questions",
  study: "AI for study",
  work: "AI at work",
  sources: "Questions about a source",
  security: "Scams & safety",
  other: "Other",
};

const TOPICS_VI: Record<Topic, string> = {
  ai: "Hỏi về AI",
  study: "AI cho việc học",
  work: "AI trong công việc",
  sources: "Hỏi về một nguồn",
  security: "Lừa đảo & an toàn",
  other: "Khác",
};

export const topicNames = (locale: Locale) => (locale === "vi" ? TOPICS_VI : TOPICS);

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

// ----- Library: tài liệu gốc (paper, báo cáo của tổ chức, bài viết, PDF) -----
export const LIBRARY_KINDS = ["paper", "report", "article", "pdf"] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];

export const LIBRARY_KIND_LABELS: Record<LibraryKind, string> = {
  paper: "Paper",
  report: "Report",
  article: "Article",
  pdf: "PDF",
};

const LIBRARY_KIND_LABELS_VI: Record<LibraryKind, string> = {
  paper: "Bài nghiên cứu",
  report: "Báo cáo",
  article: "Bài viết",
  pdf: "PDF",
};

export const libraryKindNames = (locale: Locale) => (locale === "vi" ? LIBRARY_KIND_LABELS_VI : LIBRARY_KIND_LABELS);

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
