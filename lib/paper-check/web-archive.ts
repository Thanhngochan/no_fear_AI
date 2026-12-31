// Kiểm tra trang web được trích dẫn qua Internet Archive (web.archive.org), kho lưu bản sao của các trang web.
// Không mở thẳng link người dùng dán: server chỉ gọi một địa chỉ cố định, nên không ai dùng web này để dò mạng nội bộ,
// và nhiều trang (báo, chính phủ) chặn server lạ nhưng vẫn có bản sao trong kho.
// Có bản sao và tên trang khớp tên trong trích dẫn: trang có thật. Không có bản sao thì KHÔNG nói lên điều gì.
import { isIP } from "node:net";
import { translator, type Locale } from "../i18n";
import { MATCH_THRESHOLD, normalizeTitle, titleSimilarity } from "./match";
import type { ParsedReference } from "./references";
import { firstUrl, type SelfCheck } from "./source-type";
import { cleanText } from "./text";

const ARCHIVE = "https://web.archive.org";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.no-fear.dev";
const TIMEOUT_MS = 7000;
// Tên trang nằm ở đầu file HTML, không cần tải hết
const MAX_BYTES = 300_000;

export type ArchivedPage = { titles: string[]; url: string };

/** Link có thể hỏi kho lưu trữ, hoặc null: địa chỉ nội bộ, có mật khẩu, hay cổng lạ thì không gửi đi đâu cả. */
export function publicUrl(raw: string): string | null {
  const url = firstUrl(raw);
  if (!url || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (isIP(host) || !host.includes(".") || /\.(?:local|localhost|internal|lan|home|test|example|invalid)$/.test(host)) return null;
  url.hash = "";
  return url.href;
}

// cleanText chỉ đổi vài mã phổ biến; tên trang web còn hay có &#8211; và &ndash;
const NAMED: Record<string, string> = { nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", middot: "·", raquo: "»", laquo: "«", bull: "•", apos: "'" };
const decode = (s: string) =>
  s
    .replace(/&#(?:x([\da-f]{1,6})|(\d{1,7}));/gi, (m, hex, dec) => {
      const code = hex ? parseInt(hex, 16) : Number(dec);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&([a-z]+);/gi, (m, name) => NAMED[name.toLowerCase()] ?? m);

/** <title>, og:title và <h1> đầu tiên của trang. */
export function pageTitles(html: string): string[] {
  const og = html.match(/<meta\b[^>]*\bproperty=["']og:title["'][^>]*>/i)?.[0].match(/\bcontent=(?:"([^"]*)"|'([^']*)')/i);
  const found = [html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1], og?.[1] ?? og?.[2], html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]];
  return [...new Set(found.map((s) => cleanText(s && decode(s))).filter(Boolean))];
}

/** "Depression | Mayo Clinic" khớp với "Depression": tên trang web hay đứng kèm sau dấu phân cách. */
export function sameTitle(cited: string, titles: string[]): boolean {
  const want = normalizeTitle(cited);
  if (!want) return false;
  return titles.some((title) => {
    const parts = title.split(/\s+[|–—\-·•»«:]+\s+/);
    // Ghép dần từ đầu, vì chính tên bài cũng có thể có dấu gạch
    const starts = parts.map((_, i) => parts.slice(0, i + 1).join(" "));
    return [...starts, ...parts].some((p) => {
      const have = normalizeTitle(p);
      if (have === want) return true;
      // Tên ngắn thì phải giống hẳn: "Mental health" và "Oral health" chỉ khác một từ
      return want.split(" ").length >= 4 && have.split(" ").length >= 4 && titleSimilarity(cited, p) >= MATCH_THRESHOLD;
    });
  });
}

async function readStart(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  void reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/** null = kho không có bản sao; undefined = kho không trả lời. */
export async function fetchArchived(url: string): Promise<ArchivedPage | null | undefined> {
  try {
    // "2id_": chuyển tới bản sao mới nhất, "id_" là file gốc, không có thanh công cụ của kho
    const res = await fetch(`${ARCHIVE}/web/2id_/${url}`, {
      headers: { "User-Agent": `NoFearAI-ReferenceCheck/1.0 (${SITE}/tools/reference-check)` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.status === 404) return null;
    if (!res.ok || (res.url && new URL(res.url).hostname !== new URL(ARCHIVE).hostname)) {
      // Chỉ ghi mã lỗi, không ghi link của người dùng
      console.warn(`web archive: HTTP ${res.status}`);
      return undefined;
    }
    const isHtml = /html/i.test(res.headers.get("content-type") ?? "");
    if (!isHtml) void res.body?.cancel().catch(() => {});
    return { titles: isHtml ? pageTitles(await readStart(res)) : [], url: `${ARCHIVE}/web/2/${url}` };
  } catch (e) {
    const cause = e instanceof Error ? (e.cause as { code?: string } | undefined)?.code : undefined;
    console.warn(`web archive: ${e instanceof Error ? e.name : "error"} ${cause ?? ""}`);
    return undefined;
  }
}

export type PageResult = { found: boolean; note: string; link?: SelfCheck["links"][number] };

/** undefined = không có link hỏi được, hoặc kho không trả lời: giữ nguyên kết quả cũ. */
export async function findPage(ref: ParsedReference, locale: Locale): Promise<PageResult | undefined> {
  const t = translator(locale);
  const url = publicUrl(ref.raw);
  const cited = ref.title ?? ref.shortName;
  if (!url || !cited) return undefined;
  const page = await fetchArchived(url);
  if (page === undefined) return undefined;
  if (page === null) {
    return {
      found: false,
      note: t(
        "The Internet Archive has no copy of this address. That alone does not mean the page is made up: many pages are never saved there.",
        "Internet Archive không có bản sao của địa chỉ này. Chỉ vậy thì chưa có nghĩa là trang bịa, vì nhiều trang chưa từng được lưu ở đó.",
      ),
    };
  }
  const link = { label: t("See the saved copy", "Xem bản sao đã lưu"), url: page.url };
  if (sameTitle(cited, page.titles)) {
    return {
      found: true,
      note: t(
        "This page is real: the Internet Archive has a copy at this address with the same title. Check the author and date on the page yourself.",
        "Trang này có thật: Internet Archive có bản sao ở đúng địa chỉ này, cùng tên. Bạn tự xem lại tác giả và ngày đăng trên trang nhé.",
      ),
      link,
    };
  }
  return {
    found: false,
    note: page.titles.length
      ? t(
          `The Internet Archive has a copy of this address, but its title is different: “${page.titles[0].slice(0, 150)}”.`,
          `Internet Archive có bản sao của địa chỉ này, nhưng tên trang lại khác: “${page.titles[0].slice(0, 150)}”.`,
        )
      : t(
          "The Internet Archive has a copy of this address, but its title could not be read.",
          "Internet Archive có bản sao của địa chỉ này, nhưng không đọc được tên trang.",
        ),
    link,
  };
}
