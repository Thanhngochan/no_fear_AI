// Loại đầu vào và loại kết quả của một lần kiểm tra, dùng cho thống kê và nút 👍👎.
// Phải khớp với CHECK trong supabase/migrations/007_paper_check_stats_subscribers.sql và 011_copy_mla.sql.
// File này không gọi server, nên component chạy trên trình duyệt cũng import được.
// Nút copy trong Reference Check: cả danh mục APA, MLA, Harvard, và một trích dẫn Harvard
export const PC_COPY_EVENTS = ["copy_apa", "copy_mla", "copy_harvard", "copy_harvard_one"] as const;
export const PC_EVENTS = ["check", "helpful", "not_helpful", "share", ...PC_COPY_EVENTS] as const;
export const PC_INPUT_KINDS = ["doi", "arxiv", "pmid", "title", "list"] as const;
export const PC_RESULTS = [
  "red",
  "caution",
  "clear",
  "notice",
  "not_found",
  "error",
  "too_short",
  "title_match",
  "title_close",
  "title_none",
] as const;

export type PcEvent = (typeof PC_EVENTS)[number];
export type PcCopyEvent = (typeof PC_COPY_EVENTS)[number];
export type PcInputKind = (typeof PC_INPUT_KINDS)[number];
export type PcResult = (typeof PC_RESULTS)[number];

export type PcOutcome = { kind: PcInputKind; result: PcResult };

// Tên dễ đọc cho trang thống kê của admin
export const PC_RESULT_LABELS: Record<PcResult, string> = {
  red: "Red flag",
  caution: "Use with caution",
  clear: "No red flags",
  notice: "DOI is a notice",
  not_found: "ID not found",
  error: "Databases unreachable",
  too_short: "Input too short",
  title_match: "Title: match",
  title_close: "Title: similar only",
  title_none: "Title: not found",
};

export const PC_COPY_LABELS: Record<PcCopyEvent, string> = {
  copy_apa: "Copied: APA 7th list",
  copy_mla: "Copied: MLA 9 list",
  copy_harvard: "Copied: Harvard list",
  copy_harvard_one: "Copied: one Harvard reference",
};

export const PC_KIND_LABELS: Record<PcInputKind, string> = {
  doi: "DOI",
  arxiv: "arXiv ID",
  pmid: "PubMed ID",
  title: "Title",
  list: "Reference list",
};
