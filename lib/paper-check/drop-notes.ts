// Bỏ các gạch đầu dòng ghi chú dưới mỗi nguồn ("- Phân tích các nghiên cứu về..."): đó không phải là nguồn.
// Tiêu đề nhóm và bảng nằm giữa danh sách cũng vậy.
// Danh sách mà chính các nguồn được gạch đầu dòng thì giữ nguyên.
import { looksLikeReference } from "./only-references";
import { NUMBERING } from "./references";

const BULLET = /^(\s*)(?:[-•●○◦▪‣·]|[–—](?=\s+\p{L}))\s+(?=\S)/u;
// Gạch đầu dòng chỉ có đường link hay DOI của nguồn phía trên: "- DOI: 10.1000/xyz"
const ONLY_LINK = /^(?:(?:doi|link|url)\s*:?\s*)?((?:https?:\/\/|doi\.org\/|10\.\d{4,9}\/)\S+)$/i;
const HAS_LINK = /https?:\/\/|\b10\.\d{4,9}\//i;
// Tiêu đề nhóm ("## Nhóm 2. ...") và hàng của bảng trong câu trả lời của chatbot
const NOT_IN_LIST = /^(?:#{1,6}\s|\|.*\|$)/;
const CONTINUES = /^\p{Ll}/u;

/** Số dòng không đổi: ghi chú thành dòng trống. */
export function dropNotes(lines: string[]): string[] {
  const out = [...lines];
  let ref: { line: number; indent: number; bullet: boolean } | null = null;
  let inNote = false;
  lines.forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    if (NOT_IN_LIST.test(t)) {
      out[i] = "";
      inNote = false;
      return;
    }
    const bullet = line.match(BULLET);
    if (!bullet) {
      if (inNote && CONTINUES.test(t)) {
        out[i] = "";
        return;
      }
      inNote = false;
      if (NUMBERING.test(t) || looksLikeReference(t)) ref = { line: i, indent: line.length - line.trimStart().length, bullet: false };
      return;
    }
    const content = line.slice(bullet[0].length).trim();
    const indent = bullet[1].length;
    inNote = false;
    if (looksLikeReference(content) && !ONLY_LINK.test(content)) {
      ref = { line: i, indent, bullet: true };
      return;
    }
    if (!ref || (ref.bullet && indent <= ref.indent)) return;
    const link = content.match(ONLY_LINK)?.[1];
    if (link && !lines.slice(ref.line, i).some((l) => HAS_LINK.test(l))) out[ref.line] = `${out[ref.line].trimEnd()} ${link}`;
    out[i] = "";
    inNote = true;
  });
  return out;
}
