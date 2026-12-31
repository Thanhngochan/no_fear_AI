// Mở trang web được trích dẫn để xem tên trang có khớp tên trong trích dẫn không (chỉ chạy trên server).
// Khớp: trang có thật. Không mở được thì KHÔNG nói lên điều gì, vì nhiều trang chặn máy tự động.
//
// Link là do người dùng dán, nên phải chặn việc mượn server này để dò mạng nội bộ (SSRF):
//  - chỉ http/https ở cổng mặc định, không nhận địa chỉ IP, tên máy nội bộ hay link kèm mật khẩu;
//  - kiểm tra địa chỉ IP ngay trong bước `lookup` của kết nối, nên tên miền không thể đổi IP sau khi đã kiểm tra;
//  - tự đi theo từng lần chuyển hướng và kiểm tra lại từ đầu.
import { lookup as dnsLookup } from "node:dns";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { translator, type Locale } from "../i18n";
import { MATCH_THRESHOLD, normalizeTitle, titleSimilarity } from "./match";
import type { ParsedReference } from "./references";
import { firstUrl } from "./source-type";
import { cleanText } from "./text";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.no-fear.dev";
const TIMEOUT_MS = 7000;
const MAX_REDIRECTS = 4;
// Tên trang nằm ở đầu file HTML, không cần tải hết
const MAX_BYTES = 500_000;

const PRIVATE_V4 = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) PRIVATE_V4.addSubnet(net, bits, "ipv4");
// IPv6 thì làm ngược lại: chỉ nhận dải công cộng 2000::/3, trừ các dải có thể gói một địa chỉ IPv4 bên trong
const PUBLIC_V6 = new BlockList();
PUBLIC_V6.addSubnet("2000::", 3, "ipv6");
const WRAPPED_V6 = new BlockList();
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]] as const) WRAPPED_V6.addSubnet(net, bits, "ipv6");

export function isPublicAddress(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) return !PRIVATE_V4.check(ip, "ipv4");
  return kind === 6 && PUBLIC_V6.check(ip, "ipv6") && !WRAPPED_V6.check(ip, "ipv6");
}

/** Có được mở địa chỉ này không (chưa tính IP mà tên miền trỏ tới, xem publicLookup). */
export function isPublicUrl(url: URL): boolean {
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return false;
  const host = url.hostname.replace(/^\[|\]$|\.$/g, "").toLowerCase();
  return !isIP(host) && host.includes(".") && !/\.(?:local|localhost|internal|lan|home|arpa|test|example|invalid)$/.test(host);
}

// Kết nối dùng đúng địa chỉ trả về ở đây, nên không có khoảng hở giữa lúc kiểm tra và lúc kết nối
export const publicLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, found) => {
    if (err) return callback(err, "", 0);
    if (!found.length || !found.every((a) => isPublicAddress(a.address))) return callback(new Error("not a public address"), "", 0);
    if (options.all) return callback(null, found);
    callback(null, found[0].address, found[0].family);
  });
};

export type Opened = { status: number; type?: string; location?: string; body: () => Promise<string> };

async function readStart(res: IncomingMessage): Promise<string> {
  const encoding = res.headers["content-encoding"];
  const unzip = encoding === "gzip" ? createGunzip() : encoding === "br" ? createBrotliDecompress() : encoding === "deflate" ? createInflate() : null;
  const stream: Readable = unzip ? res.on("error", (e) => unzip.destroy(e)).pipe(unzip) : res;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    chunks.push(chunk as Buffer);
    size += (chunk as Buffer).length;
    if (size >= MAX_BYTES) break;
  }
  const charset = /charset=["']?([\w-]+)/i.exec(res.headers["content-type"] ?? "")?.[1] ?? "utf-8";
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(charset);
  } catch {
    decoder = new TextDecoder();
  }
  return decoder.decode(Buffer.concat(chunks));
}

function open(url: URL, signal: AbortSignal): Promise<Opened> {
  return new Promise((resolve, reject) => {
    const request = url.protocol === "https:" ? httpsRequest : httpRequest;
    const req = request(
      url,
      {
        agent: false, // không dùng lại kết nối cũ, để lần nào cũng qua publicLookup
        lookup: publicLookup,
        signal,
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "Accept-Encoding": "gzip, br",
          "Accept-Language": "en,vi;q=0.8",
          // Nói rõ mình là ai, không giả làm trình duyệt của người dùng
          "User-Agent": `Mozilla/5.0 (compatible; NoFearAI-ReferenceCheck/1.0; +${SITE}/tools/reference-check)`,
        },
      },
      (res) => {
        const close = () => req.destroy();
        const status = res.statusCode ?? 0;
        if (status !== 200) close();
        resolve({ status, type: res.headers["content-type"], location: res.headers.location, body: () => readStart(res).finally(close) });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

// Test thay hàm này để không gọi mạng thật
export const web = { open };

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

const NOT_FOUND = /^\W*(?:error\s*)?404\b|^(?:sorry\W+)?(?:the )?page (?:not found|cannot be found|can[’']t be found)|^không tìm thấy trang/i;

export type PageAnswer = { titles: string[] } | "gone";

/** "gone" = trang báo không tồn tại (404, 410); undefined = không mở được, không kết luận gì. */
export async function fetchTitles(start: URL): Promise<PageAnswer | undefined> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    let url = start;
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      if (!isPublicUrl(url)) return undefined;
      const res = await web.open(url, signal);
      if (res.status >= 300 && res.status < 400 && res.location) {
        url = new URL(res.location, url);
        continue;
      }
      if (res.status === 404 || res.status === 410) return "gone";
      if (res.status !== 200 || !/html/i.test(res.type ?? "")) return undefined;
      const titles = pageTitles(await res.body());
      // who.int và nhiều trang vẫn trả mã 200 cho trang báo lỗi
      return titles[0] && NOT_FOUND.test(titles[0]) ? "gone" : { titles };
    }
  } catch {
    // Trang chặn, quá chậm, hoặc địa chỉ không công khai
  }
  return undefined;
}

export type PageResult = { found: boolean; note: string };

/** undefined = không có link mở được: giữ nguyên kết quả cũ. */
export async function findPage(ref: ParsedReference, locale: Locale): Promise<PageResult | undefined> {
  const t = translator(locale);
  const url = firstUrl(ref.raw);
  const cited = ref.title ?? ref.shortName;
  if (!url || !cited) return undefined;
  const page = await fetchTitles(url);
  if (page === undefined) return undefined;
  if (page === "gone") {
    return {
      found: false,
      note: t(
        "This link says the page does not exist. It may have moved, or the address may be wrong or made up. Search for the title on that website.",
        "Link này báo là không có trang đó. Có thể trang đã chuyển chỗ, hoặc địa chỉ sai hay không có thật. Bạn tìm tên bài trên chính trang web đó nhé.",
      ),
    };
  }
  if (!page.titles.length) return undefined;
  if (sameTitle(cited, page.titles)) {
    return {
      found: true,
      note: t(
        "The link opens a page with this title. Check the author and date on the page yourself.",
        "Link mở ra đúng trang có tên này. Bạn tự xem lại tác giả và ngày đăng trên trang nhé.",
      ),
    };
  }
  const shown = page.titles[0].slice(0, 150);
  return {
    found: false,
    note: t(
      `The link opens, but the page has a different title: “${shown}”. Check that it is the page you mean.`,
      `Link mở được, nhưng trang có tên khác: “${shown}”. Bạn xem có đúng là trang mình muốn trích không.`,
    ),
  };
}
