// Link chia sẻ kết quả Reference Check.
// Không lưu gì trên server: danh sách được nén rồi đặt sau dấu # của link (/tools/reference-check#list=...).
// Phần sau # không bao giờ được trình duyệt gửi lên server, nên không vào log hay Analytics.
// Người mở link sẽ được kiểm tra lại danh sách ngay lúc đó, nên không ai làm giả được kết quả "Found".
import { localePath, type Locale } from "../i18n";
import { MAX_LIST_LENGTH } from "./references";

export const SHARE_PREFIX = "#list=";
// Danh sách của chính người dùng, chuyển từ trang So trích dẫn sang (không phải ai chia sẻ)
export const OWN_PREFIX = "#mylist=";
const VERSION = "1.";

// Danh sách mẫu cho nút "Try an example": bài thật, bài bị rút lại (retracted), và một trích dẫn bịa.
// Trích dẫn số 4 do No Fear AI tự đặt ra: không có bài báo nào như vậy.
export const EXAMPLE_LIST = [
  "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539",
  "Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, L., & Polosukhin, I. (2017). Attention is all you need. arXiv:1706.03762",
  "Wakefield, A. J., Murch, S. H., Anthony, A., et al. (1998). Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children. The Lancet, 351(9103), 637–641. https://doi.org/10.1016/S0140-6736(97)11096-0",
  "Harrington, M. J., & Okafor, C. (2022). Midnight prompting: Late-night chatbot use and essay originality in first-year accounting cohorts. Journal of Study Habits and Technology, 9(3), 201–219.",
].join("\n");

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, maxOut: number) {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // Chặn link được chế để giải nén ra dữ liệu khổng lồ
    if (size > maxOut) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** Nén danh sách thành đoạn mã đặt sau "#list=". */
export async function encodeList(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text.trim().slice(0, MAX_LIST_LENGTH));
  const packed = await pipe(bytes, new CompressionStream("deflate-raw"), Number.MAX_SAFE_INTEGER);
  return VERSION + toBase64Url(packed!);
}

/** Giải mã đoạn sau "#list="; sai định dạng hoặc quá dài thì trả về null. */
export async function decodeList(code: string): Promise<string | null> {
  if (!code.startsWith(VERSION)) return null;
  const bytes = fromBase64Url(code.slice(VERSION.length));
  if (!bytes || !bytes.length) return null;
  try {
    // UTF-8: mỗi ký tự tối đa 4 byte
    const out = await pipe(bytes, new DecompressionStream("deflate-raw"), MAX_LIST_LENGTH * 4);
    if (!out) return null;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(out).trim();
    return text && text.length <= MAX_LIST_LENGTH ? text : null;
  } catch {
    return null;
  }
}

/** Link tới trang Reference Check trống, không kèm danh mục nào: để mời người khác dùng. */
export function toolLink(origin: string, locale: Locale = "en"): string {
  return `${origin}${localePath(locale, "/tools/reference-check")}`;
}

/** Link mở Reference Check với danh sách của chính người dùng (từ /tools/citation-match). */
export async function ownListLink(origin: string, text: string, locale: Locale = "en"): Promise<string> {
  return `${toolLink(origin, locale)}${OWN_PREFIX}${await encodeList(text)}`;
}

/** Link đầy đủ để chia sẻ (luôn trỏ về trang Reference Check, kể cả khi kiểm tra ở trang chủ). */
export async function shareLink(origin: string, text: string, locale: Locale = "en"): Promise<string> {
  return `${toolLink(origin, locale)}${SHARE_PREFIX}${await encodeList(text)}`;
}
