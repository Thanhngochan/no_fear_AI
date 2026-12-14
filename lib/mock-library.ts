// Dữ liệu mẫu cho trang Library, dùng khi CHƯA kết nối Supabase.
import type { LibraryItem } from "@/lib/types";

export const MOCK_LIBRARY: LibraryItem[] = [
  {
    id: 1,
    kind: "book",
    title: "The Psychology of Money",
    authors: "Morgan Housel",
    year: 2020,
    url: null,
    category: "reviews",
    tags: ["psychology-of-money", "morgan-housel", "personal-finance"],
    summary:
      "Short essays on how behaviour, not intelligence, shapes money decisions. The chapter \"Wealth is what you don't see\" was adapted for the 2026 THPT English exam.",
    commentary: "",
    created_at: "2026-12-06T09:00:00Z",
  },
  {
    id: 2,
    kind: "book",
    title: "The Hamlet Doctrine: Knowing Too Much, Doing Nothing",
    authors: "Simon Critchley, Jamieson Webster",
    year: 2013,
    url: null,
    category: "reviews",
    tags: ["hamlet", "philosophy"],
    summary:
      "A philosopher and a psychoanalyst read Hamlet as a play about why knowing what to do does not make us act.",
    commentary: "",
    created_at: "2026-12-02T09:00:00Z",
  },
  {
    id: 3,
    kind: "book",
    title: "The Art of Spending Money",
    authors: "Morgan Housel",
    year: 2025,
    url: null,
    category: "reviews",
    tags: ["morgan-housel", "personal-finance"],
    summary: "A follow-up to The Psychology of Money about spending in line with your values.",
    commentary: "",
    created_at: "2026-11-24T09:00:00Z",
  },
];
