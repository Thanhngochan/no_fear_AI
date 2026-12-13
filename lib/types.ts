export type Category = "books" | "ai" | "security";

export const CATEGORIES: Record<Category, string> = {
  books: "Books",
  ai: "AI tools",
  security: "Security",
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: Category;
  rating: number | null;
  read_mins: number;
  created_at: string;
};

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

export type Reply = {
  id: number;
  body: string;
  user_id: string;
  author: string;
  is_hidden: boolean;
  created_at: string;
};
