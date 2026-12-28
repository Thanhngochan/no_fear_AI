// Các bài nổi bật, hợp với công cụ kiểm tra trích dẫn. Muốn đổi bài: sửa danh sách slug này.
// Trang chủ hiện HOME_GUIDES bài đầu, trang /guides hiện cả danh sách lên trên cùng.
// Bài không có ở đây vẫn giữ nguyên link và vẫn nằm trong /guides, chỉ không lên trang chủ.
// Muốn ẩn hẳn một bài khỏi các trang danh sách: thêm slug vào HIDDEN_SLUGS bên dưới.
export const FEATURED_SLUGS = [
  "check-if-chatgpt-made-up-your-sources",
  "reference-ai-in-assignments",
  "what-is-a-retraction",
  "improve-academic-english-with-ai",
  "why-ai-sounds-sure-when-wrong",
];

export const HOME_GUIDES = 3;

// Bài không nói về việc soát nguồn: không hiện ở trang chủ, Guides, chủ đề, tag và sitemap, và có thẻ noindex.
// Bài vẫn còn trong database và link trực tiếp vẫn mở được. Muốn hiện lại: xóa slug khỏi danh sách.
export const HIDDEN_SLUGS = [
  "web-security-words-explained",
  "fake-ai-apps-and-extensions",
  "deepfake-calls-voice-clones",
  "what-not-to-paste-into-ai-at-work",
  "ai-words-explained",
];

export const isHiddenPost = (slug: string) => HIDDEN_SLUGS.includes(slug);
