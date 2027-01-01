// Đếm ẩn danh công cụ luận văn có được dùng không. Chỉ gửi một trong hai chữ:
//  "file"   = đã soát được một file Word
//  "answer" = đã viết đủ ba phần cho ít nhất một câu
// Mỗi loại mỗi ngày tối đa một lần cho một trình duyệt. Máy đã mở ?me=1 thì không đếm (lib/check-visits.ts).
// localStorage chỉ giữ ngày gần nhất của từng loại. Tên file, nội dung bài và câu trả lời không bao giờ được gửi.
import { localDay, ME_KEY } from "@/lib/check-visits";

export const THESIS_USES = ["file", "answer"] as const;
export type ThesisUse = (typeof THESIS_USES)[number];

const key = (use: ThesisUse) => `nf-thesis-${use}`;

/** true khi cần gửi đi một lượt. */
export function recordThesisUse(store: Pick<Storage, "getItem" | "setItem">, use: ThesisUse, today = localDay()): boolean {
  try {
    if (store.getItem(ME_KEY) || store.getItem(key(use)) === today) return false;
    store.setItem(key(use), today);
    return true;
  } catch {
    return false;
  }
}

export function countThesisUse(use: ThesisUse): void {
  try {
    if (!recordThesisUse(window.localStorage, use)) return;
    void fetch("/api/thesis-use", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ use }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {});
  } catch {
    // trình duyệt chặn localStorage
  }
}
