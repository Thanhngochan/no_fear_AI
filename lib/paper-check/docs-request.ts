// Đọc yêu cầu từ thanh bên Google Docs (google-docs-addon/). Hàm thuần, không gọi mạng, để test được.
import { z } from "zod";
import { LOCALES } from "../i18n";
import type { RefResult } from "./reference-lookup";
import { cleanReference, MAX_LIST_LENGTH, MAX_REFERENCES } from "./references";

// Thanh bên của Apps Script chạy trong iframe có địa chỉ dạng https://n-<mã>-script.googleusercontent.com.
// Đây chỉ là cách không cho trang web khác dùng ké API từ trình duyệt. Chương trình chạy ngoài trình duyệt
// tự đặt được header Origin, nên giới hạn lượt gọi vẫn phải làm ở Vercel Firewall.
const SIDEBAR_ORIGIN = /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$/;

export function isSidebarOrigin(origin: string | null): origin is string {
  return origin !== null && SIDEBAR_ORIGIN.test(origin);
}

// JSON có dấu tiếng Việt và ký tự thoát nên cho rộng hơn MAX_LIST_LENGTH
export const MAX_BODY_BYTES = MAX_LIST_LENGTH * 4;

// Mỗi phần tử là đúng một trích dẫn, và results[i] trả về luôn ứng với references[i]
const schema = z.object({
  references: z
    .array(z.string().max(3000).transform(cleanReference).pipe(z.string().min(1)))
    .min(1)
    .max(MAX_REFERENCES),
  locale: z.enum(LOCALES).default("en"),
  // Thanh bên bản cũ không gửi số này (xem forSidebar)
  version: z.number().int().default(1),
});

export type DocsRequest = z.infer<typeof schema>;

// Google không tự cập nhật thanh bên, nên bản đã cài từ trước vẫn gọi API này. Bản 1 không biết trạng thái "unsupported"
// và sẽ lặng lẽ bỏ mất trích dẫn đó, nên đổi thành "Could not check"; phần giải thích vẫn nằm trong notes.
export function forSidebar(results: RefResult[], version: number): RefResult[] {
  if (version >= 2) return results;
  return results.map((r) => (r.status === "unsupported" ? { ...r, status: "error" } : r));
}

export function readDocsRequest(body: string): DocsRequest | null {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return null;
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return null;
  return parsed.data.references.join("").length <= MAX_LIST_LENGTH ? parsed.data : null;
}
