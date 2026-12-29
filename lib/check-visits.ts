// Đếm ẩn danh số lần quay lại: một trình duyệt đã bấm "Kiểm tra" vào bao nhiêu NGÀY khác nhau.
// localStorage chỉ giữ hai thứ: số ngày và ngày gần nhất. Không có mã nhận dạng, không có nội dung.
// Gửi đi chỉ là nhóm "1", "2" hoặc "3+", mỗi ngày tối đa một lần cho một trình duyệt.
// Nhờ vậy (số lượt nhóm 2) / (số lượt nhóm 1) đọc được là tỉ lệ quay lại.
//
// Máy của mình: mở trang có ?me=1 một lần (mỗi trình duyệt một lần) để không bị đếm, ?me=0 để đếm trở lại.

export const VISIT_GROUPS = ["1", "2", "3+"] as const;
export type VisitGroup = (typeof VISIT_GROUPS)[number];

export const VISITS_KEY = "nf-check-days";
export const ME_KEY = "nf-me"; // chỉ có trên máy đã mở ?me=1

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Ngày theo giờ trên máy người dùng: "2026-12-29"
export function localDay(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function read(store: Store): { days: number; last: string } {
  try {
    const v = JSON.parse(store.getItem(VISITS_KEY) ?? "");
    if (Number.isInteger(v?.days) && v.days > 0 && typeof v.last === "string") return { days: v.days, last: v.last };
  } catch {
    // chưa có, hoặc bị sửa hỏng: coi như lần đầu
  }
  return { days: 0, last: "" };
}

// Trả về nhóm cần gửi, hoặc null khi không gửi gì (đã đếm hôm nay, máy của mình, trình duyệt chặn lưu)
export function recordCheckDay(store: Store, today = localDay()): VisitGroup | null {
  try {
    if (store.getItem(ME_KEY)) return null;
    const { days, last } = read(store);
    if (last === today) return null;
    store.setItem(VISITS_KEY, JSON.stringify({ days: days + 1, last: today }));
    return VISIT_GROUPS[Math.min(days, 2)];
  } catch {
    return null;
  }
}

// ?me=1 / ?me=0. Trả về trạng thái mới để báo cho người mở, null khi địa chỉ không có ?me
export function applyMeParam(store: Store, search: string): "off" | "on" | "blocked" | null {
  const me = new URLSearchParams(search).get("me");
  if (me !== "1" && me !== "0") return null;
  try {
    if (me === "1") {
      store.setItem(ME_KEY, "1");
      store.removeItem(VISITS_KEY);
      return "off";
    }
    store.removeItem(ME_KEY);
    return "on";
  } catch {
    return "blocked";
  }
}

// Gọi khi người dùng bấm "Kiểm tra". Không đợi, không báo lỗi: đếm hỏng thì việc kiểm tra vẫn chạy bình thường.
export function countCheckRun(): void {
  try {
    const group = recordCheckDay(window.localStorage);
    if (!group) return;
    void fetch("/api/check-run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "check_run", group }),
      credentials: "omit", // không gửi kèm cookie đăng nhập
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {});
  } catch {
    // trình duyệt chặn localStorage
  }
}
