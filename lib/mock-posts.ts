// Dữ liệu mẫu, dùng khi CHƯA kết nối Supabase (chỉ để xem giao diện ở máy).
// Sau khi kết nối, bài viết sẽ lấy từ bảng "posts" trong database.
import type { Post } from "@/lib/types";

export const MOCK_POSTS: Post[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "check-an-ai-answer",
    title: "How to check an AI answer in two minutes",
    excerpt: "Chatbots can sound sure and still be wrong. A quick routine for checking what they tell you.",
    body:
      "AI chatbots write by predicting likely text, so a wrong answer can sound as confident as a right one. NIST calls this **confabulation**.\n\n## The two-minute routine\n1. Ask the chatbot where the claim comes from.\n2. Open that source yourself. Does it exist? Does it say the same thing?\n3. Check the date on the source.\n4. If it is a research paper, run it through Paper Check.\n\n> If you can't find the original, treat the claim as unconfirmed.",
    category: "research",
    tags: ["fact-checking", "hallucinations"],
    sources: [
      {
        title: "NIST AI 600-1: Generative AI Profile (2024)",
        url: "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence",
      },
      { title: "APA Style blog: How to cite ChatGPT", url: "https://apastyle.apa.org/blog/how-to-cite-chatgpt" },
    ],
    read_mins: 2,
    created_at: "2026-12-16T00:00:00Z",
    updated_at: "2026-12-16T00:00:00Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    slug: "what-not-to-paste-into-ai",
    title: "What not to paste into an AI chatbot at work",
    excerpt: "Some chats are read by human reviewers. A short checklist before you paste anything in.",
    body:
      "Google's Gemini privacy page says some chats are read by human reviewers and asks people not to enter confidential information.\n\n## Before you paste\n- Client names, contracts or prices\n- Passwords, keys or internal links\n- Personal details about colleagues or customers\n\nWhen in doubt, check your company's AI policy first.",
    category: "ai-work",
    tags: ["privacy", "office-work"],
    sources: [{ title: "Google: Gemini Apps Privacy Hub", url: "https://support.google.com/gemini/answer/13594961?hl=en" }],
    read_mins: 2,
    created_at: "2026-12-15T00:00:00Z",
    updated_at: "2026-12-15T00:00:00Z",
  },
];
