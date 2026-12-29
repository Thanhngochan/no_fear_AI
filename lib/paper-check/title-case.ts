// Đổi tên bài sang kiểu viết hoa của MLA: viết hoa từ đầu, từ cuối và mọi từ chính; viết thường mạo từ, giới từ,
// liên từ kết hợp và "to". https://style.mla.org/capitalization-of-titles/
// Tên không phải tiếng Anh thì giữ nguyên, vì MLA viết theo quy tắc của ngôn ngữ đó.
// Máy không biết "since" là giới từ (viết thường) hay liên từ (viết hoa), nên trả về những từ như vậy trong `unsure` để nhắc người dùng.
import { capital, isShouting, PLAIN, sentenceCase, STARTS } from "./sentence-case";
import { isVietnameseText } from "./vietnamese";

// Không có "up", "down", "off", "out": trong tên bài chúng hay đi liền động từ ("Scaling Up"), khi đó phải viết hoa
const SMALL = new Set(
  `a an the and but for nor or so yet
  about above across after against along amid among around as at before behind below beneath beside besides between beyond by
  concerning despite during except from in inside into like near of on onto outside over past per regarding since through throughout
  till to toward towards under underneath unlike until upon versus via vs with within without`.split(/\s+/),
);

// Vừa là giới từ, vừa là liên từ hoặc trạng từ
const AMBIGUOUS = new Set("after before since till until up down off out".split(" "));

// Để nguyên chữ thường: từ nối trong họ ("van der Waals"), chữ Latin, tên loài hay gặp ("Escherichia coli")
const NAME_PARTICLES = new Set("van von der den de da di du del della la le ten ter al".split(" "));
const KEPT = /\b(?:in (?:vitro|vivo|situ|silico|utero)|de novo|et al|ex vivo|a priori|post hoc|ad hoc|(?:\p{Lu}\p{Ll}*\.?) (?:coli|aureus|elegans|melanogaster|sapiens|cerevisiae|thaliana|falciparum|musculus))\b/gu;

// Hai từ khác nhau trong danh sách này thì gần như chắc không phải tiếng Anh
const FOREIGN = new Set("des les une dans sur pour aux der das und für von eine zur los las del una para como el por dei della nel gli het een voor".split(" "));

function isEnglish(title: string, language: string | undefined): boolean {
  if (language && !/^en/i.test(language)) return false;
  return new Set(title.toLowerCase().split(/[^\p{L}]+/u).filter((w) => FOREIGN.has(w))).size < 2;
}

// recased: tên bài viết hoa toàn bộ đã được đổi lại, nên tên riêng và chữ viết tắt có thể sai
export function titleCase(title: string, language?: string): { text: string; recased: boolean; unsure: string[] } {
  if (isVietnameseText(title)) {
    const { text, changed } = sentenceCase(title);
    return { text, recased: changed, unsure: [] };
  }
  if (!isEnglish(title, language)) return { text: title, recased: false, unsure: [] };

  const shouting = isShouting(title); // không còn phân biệt được chữ viết tắt
  const source = shouting ? title.toLowerCase() : title;
  const kept: [number, number][] = [...source.matchAll(KEPT)].map((m) => [m.index, m.index + m[0].length]);
  const unsure = new Set<string>();
  const text = source.replace(/[\p{L}\p{N}]+(?:['’]\p{L}+)*/gu, (word, at: number) => {
    const before = source.slice(0, at);
    const after = source.slice(at + word.length);
    const first = STARTS.test(before);
    // "DNA", "mRNA", "p53", "ChatGPT", "α": cách viết có chủ ý. Chữ "A" hoa đứng một mình cũng vậy ("Vitamin A Levels")
    const lower = /^\p{Ll}+(?:['’]\p{Ll}+)?$/u.test(word);
    if (!lower && !PLAIN.test(word)) return word;
    if (word.length === 1 && !(word === "a" && first) && !(/[ex]/.test(word) && /^-\p{L}{2}/u.test(after))) return word;

    const latin = kept.some(([from, to]) => at >= from && at < to);
    const last = /^["'“”‘’)\]]*(?:$|[:?!](?:\s|$|["'“”‘’)]))/.test(after);
    const small = SMALL.has(word.toLowerCase()) || (lower && NAME_PARTICLES.has(word) && /^\s+(?:\p{Ll}{2,3}\s+)?\p{Lu}/u.test(after));
    const compound = /^-\p{L}/u.test(after) && !before.endsWith("-"); // "In-Depth", nhưng "State-of-the-Art"
    const want = first || (compound && !latin) ? capital(word) : latin ? word : small && !last ? word.toLowerCase() : capital(word);
    if (!first && !last && !latin && !compound && AMBIGUOUS.has(word.toLowerCase())) unsure.add(want);
    return want;
  });
  return { text, recased: shouting, unsure: [...unsure] };
}
