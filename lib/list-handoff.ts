// Chuyển một danh mục tài liệu tham khảo sang trang Kiểm tra trích dẫn trong cùng trình duyệt:
//  - "save": người dùng bấm lưu rồi phải rời trang để đăng nhập (Google, hoặc link trong email). Quay về thì lưu nốt.
//  - "open": mở lại một danh mục đã lưu.
// Danh mục nằm trong localStorage, không nằm trong địa chỉ trang, bị xoá ngay khi đọc và hết hạn sau một giờ.
const KEY = "nf-list";
const MAX_AGE = 60 * 60 * 1000;
export const HANDOFF_PARAM = "mylist";
export const HANDOFF_PATH = `/tools/reference-check?${HANDOFF_PARAM}=1`;

export type Handoff = { text: string; todo: "save" | "open" };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function putList(store: Store, handoff: Handoff, now = Date.now()): boolean {
  try {
    store.setItem(KEY, JSON.stringify({ ...handoff, at: now }));
    return true;
  } catch {
    return false;
  }
}

export function dropList(store: Store): void {
  try {
    store.removeItem(KEY);
  } catch {
    // trình duyệt chặn localStorage
  }
}

export function takeList(store: Store, now = Date.now()): Handoff | null {
  try {
    const raw = store.getItem(KEY);
    store.removeItem(KEY);
    const data = JSON.parse(raw ?? "null") as (Handoff & { at: number }) | null;
    if (!data || typeof data.text !== "string" || !data.text || !(now - data.at < MAX_AGE)) return null;
    return { text: data.text, todo: data.todo === "save" ? "save" : "open" };
  } catch {
    return null;
  }
}
