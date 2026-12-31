// Làm sạch chữ dán từ ChatGPT (và các chatbot khác) trước khi tách nguồn: markdown, ký tự mã hoá, logo và tên trang.
// Mỗi dòng vào cho đúng một dòng ra (dòng thừa thành dòng trống), để số thứ tự dòng ở StartPicker không bị lệch.
// Chạy lại trên chữ đã sạch thì không đổi gì: trình duyệt làm sạch một lần, máy chủ làm lại một lần nữa.
import { parseDoi } from "./doi";

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…",
};

function decodeEntities(s: string): string {
  const once = (x: string) =>
    x.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,6}));/gi, (all, hex?: string, dec?: string, name?: string) => {
      if (name) return ENTITIES[name.toLowerCase()] ?? all;
      const code = hex ? parseInt(hex, 16) : Number(dec);
      // Ký tự điều khiển, kể cả xuống dòng, thành khoảng trắng để không sinh thêm dòng
      if (code < 32 || code === 0xa0) return " ";
      return code <= 0x10ffff ? String.fromCodePoint(code) : all;
    });
  // Có khi bị mã hoá hai lần: "&amp;#x20;"
  return s.includes("&") ? once(once(s)) : s;
}

// Bỏ ?utm_source=chatgpt.com và các tham số utm khác, giữ những tham số còn lại
const dropTracking = (url: string) =>
  url
    .replace(/([?&])(?:utm_[a-z]+=[^&#\s]*&?)+/gi, "$1")
    .replace(/[?&]+(?=#|$)/, "");

const unescapeMarkdown = (s: string) => s.replace(/\\([\\`*_{}[\]()#+\-.!&<>~|])/g, "$1");

// [chữ](link), ![ảnh](link). Trong link có thể có ngoặc đi theo cặp: 10.1016/S0140-6736(97)11096-0
const LABEL = String.raw`\[((?:\\.|[^[\]\\\n]|\[[^[\]\n]*\])*)\]`;
const TARGET = String.raw`((?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))+)(?:\s+"[^"\n]*")?`;
const LINK = new RegExp(String.raw`(\()?(!?)${LABEL}\(\s*${TARGET}\s*\)(\))?`, "g");
const URL_LIKE = /^(?:https?:\/\/|www\.|(?:dx\.)?doi\.org\/)/i;
const LINK_LABEL = /^(?:https?:\/\/|www\.|doi:|(?:dx\.)?doi\.org\/|10\.\d{4,9}\/)/i;
const HAS_LINK = /https?:\/\/|\b10\.\d{4,9}\//i;
const LOGO = /\/favicons?\b|favicon\./i;

// Tên trang kèm số nguồn mà ChatGPT gắn dưới mỗi mục: "PubMed+1", "PubMed Central+2PubMed+2", "js.vnu.edu.vn+1"
const DOMAIN = String.raw`[a-z0-9-]+(?:\.[a-z0-9-]+)+`;
const SITE = String.raw`(?:\p{Lu}[^+\d,;:()\n]{1,40}|${DOMAIN})\+\d{1,2}`;
const SITE_LINE = new RegExp(String.raw`^(?:${SITE})+(?:\p{Lu}[^+\d,;:()\n]{1,40})?$`, "u");
const SITE_AT_END = new RegExp(String.raw`(?<=\S)\s+(?:(?:\p{Lu}\p{L}+(?: Central)?|${DOMAIN})\+\d{1,2}\s*)+$`, "u");
// Tên trang không có số, chỉ bỏ khi đứng ngay dưới một logo
const SITE_NAME = /^\p{L}[\p{L}\p{M}&'’.-]*(?:\s[\p{L}\p{M}&'’.-]+){0,3}(?<!\.)$/u;
const LIST_TITLE = /references?|bibliography|works cited|sources|tham khảo/i;

type Cleaned = { text: string; logo: boolean };

function cleanOne(line: string): Cleaned {
  let logo = false;
  let s = decodeEntities(line)
    // Dấu trích dẫn riêng của ChatGPT
    .replace(/:contentReference\[oaicite:\d+\](?:\{index=\d+\})?|【[^】\n]*†[^】\n]*】/g, "")
    .replace(/^\s*(?:>\s?)+/, "");

  if (s.includes("](")) {
    const links: string[] = [];
    s = s.replace(LINK, (all, open: string | undefined, image: string, label: string, target: string, close: string | undefined) => {
      const url = dropTracking(unescapeMarkdown(target));
      // Chỉ bỏ cặp ngoặc bao ngoài khi cả hai nửa đều có: "([PubMed](...))"
      const wrapped = Boolean(open && close);
      const keep = (inner: string) => `${open ?? ""}${inner}${close ?? ""}`;
      const text = unescapeMarkdown(label).replace(/\*+/g, "").trim();
      if (image || LOGO.test(url) || /^image$/i.test(text)) {
        logo = true;
        return wrapped ? "" : keep("");
      }
      if (!URL_LIKE.test(url)) return all;
      if (LINK_LABEL.test(text)) return keep(parseDoi(text) && !/…|\.\.\.$/.test(text) ? dropTracking(text) : url);
      if (SITE_LINE.test(text)) return wrapped ? "" : keep("");
      if (wrapped && !/\d/.test(text)) {
        // "([PubMed](...))" chỉ ghi nơi tìm thấy; link vẫn dùng được nếu là DOI
        if (parseDoi(url)) links.push(url);
        return "";
      }
      links.push(url);
      return keep(text);
    });
    // Tên bài là link: giữ chữ tại chỗ, đưa link xuống cuối. Mỗi dòng chỉ giữ một link
    const link = links.find((u) => parseDoi(u)) ?? links[0];
    if (link && !HAS_LINK.test(s)) s = `${s.trimEnd()} ${link}`;
  }

  s = unescapeMarkdown(s)
    .replace(/<((?:https?:\/\/|www\.)[^\s<>]+)>/gi, "$1")
    .replace(/https?:\/\/\S+/gi, dropTracking)
    // Dấu "*" đầu dòng là gạch đầu dòng, không phải chữ nghiêng
    .replace(/^(\s*)\*\s+/, "$1- ")
    .replace(/\*\*/g, "")
    .replace(/(?<![\p{L}\p{N}*])\*([^\s*](?:[^*\n]*[^\s*])?)\*/gu, "$1")
    // Dấu "*" lẻ: giữ khi là phép nhân (2 * 3, 2*3) hay thuộc DOI kiểu cũ ("3.0.CO;2-*")
    .replace(/(?<!;2-)(?:(?<![\p{L}\p{N}\s])\*|\*(?![\p{L}\p{N}\s])|(?<=^|\s)\*(?=\S)|(?<=\S)\*(?=\s|$))/gu, "")
    .replace(/(?<![\p{L}\p{N}/_])_{1,2}(?=[^\s_])([^_\n]*[^\s_])_{1,2}(?![\p{L}\p{N}/_])/gu, "$1")
    .replace(/^(\s*)#{1,6}\s+(?=\d{1,3}[.)]\s)/, "$1")
    .replace(/\\$/, "")
    .trimEnd();
  if (/^\s*(?:[-_]\s*){3,}$/.test(s) || SITE_LINE.test(s.trim())) s = "";
  return { text: s.replace(SITE_AT_END, ""), logo };
}

/** Làm sạch một dòng, hoặc một nguồn đã nằm trên một dòng. */
export const cleanLine = (s: string): string => cleanOne(s).text;

/** Làm sạch cả phần dán vào. Số dòng không đổi. */
export function cleanLines(lines: string[]): string[] {
  // Dòng ngay trên (bỏ qua dòng trống) là logo của một trang
  let afterLogo = false;
  // Link ghi ở cuối câu trả lời: ([PubMed][1]) ... [1]: https://...
  const numbered = lines.some((l) => /\]\[\d{1,3}\]/.test(l));
  return lines.map((line) => {
    let l = line;
    if (numbered) {
      if (/^\s*\[\d{1,3}\]:\s+https?:\/\/\S+/.test(l)) return "";
      l = l.replace(/\s*\(\[[^[\]\n]*\]\[\d{1,3}\]\)/g, "").replace(/\[([^[\]\n]*)\]\[\d{1,3}\]/g, "$1");
    }
    const { text, logo } = cleanOne(l);
    const t = text.trim();
    if (t && (logo || afterLogo) && SITE_NAME.test(t) && t.length <= 40 && !LIST_TITLE.test(t)) {
      afterLogo = false;
      return "";
    }
    afterLogo = logo || (afterLogo && !t);
    return text;
  });
}
