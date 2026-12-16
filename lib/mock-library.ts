// Dữ liệu mẫu cho trang Library, dùng khi CHƯA kết nối Supabase.
import type { LibraryItem } from "@/lib/types";

export const MOCK_LIBRARY: LibraryItem[] = [
  {
    id: 1,
    kind: "report",
    title: "Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1)",
    authors: "National Institute of Standards and Technology",
    year: 2024,
    url: "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence",
    category: "ai-basics",
    tags: ["hallucinations", "ai-risks"],
    summary:
      "A US government guide to the risks of generative AI. It names \"confabulation\" (confidently stated but false content) and data privacy among the main ones.",
    commentary: "",
    created_at: "2026-12-16T00:00:00Z",
  },
];
