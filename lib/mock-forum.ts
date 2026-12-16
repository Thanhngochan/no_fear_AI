// Chủ đề mẫu cho Forum, dùng khi CHƯA kết nối Supabase.
import type { Reply, Thread } from "@/lib/types";

const U = "00000000-0000-4000-8000-0000000000aa";

export const MOCK_THREADS: Thread[] = [
  {
    id: 3,
    topic: "ai",
    title: "How do I start learning AI with zero coding?",
    body: "I'm in grade 12 and I want to understand AI, but I can't code yet. Where should I start?\n\n- Should I learn Python first?\n- Are there free courses that explain things simply?",
    user_id: U,
    author: "Minh",
    is_hidden: false,
    created_at: "2026-12-06T01:10:00Z",
    reply_count: 1,
  },
  {
    id: 2,
    topic: "sources",
    title: "ChatGPT gave me a study to cite. How do I know it's real?",
    body: "It gave me a title, authors and a year, but I can't find the paper on Google Scholar. Is the study made up, or am I searching wrong?",
    user_id: U,
    author: "Linh",
    is_hidden: false,
    created_at: "2026-12-05T13:30:00Z",
    reply_count: 0,
  },
  {
    id: 1,
    topic: "security",
    title: "Is it safe to paste my essays into AI tools?",
    body: "My teacher said not to paste personal information into chatbots. What counts as personal? My essays mention my school and my hometown.",
    user_id: U,
    author: "Sam",
    is_hidden: false,
    created_at: "2026-12-04T07:05:00Z",
    reply_count: 1,
  },
];

export const MOCK_REPLIES: Record<number, Reply[]> = {
  3: [
    {
      id: 11,
      body: "Start with how AI is used, not code. Try one AI tool every day for a week and write down what it gets wrong. Python can come later.",
      user_id: U,
      author: "Lucy",
      is_hidden: false,
      created_at: "2026-12-06T03:02:00Z",
    },
  ],
  1: [
    {
      id: 12,
      body: "I remove names, school and anything that identifies me before pasting. Good habit!",
      user_id: U,
      author: "Linh",
      is_hidden: false,
      created_at: "2026-12-04T09:40:00Z",
    },
  ],
};
