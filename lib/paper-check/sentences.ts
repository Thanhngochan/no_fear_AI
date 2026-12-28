// Lấy ra cả câu chứa một trích dẫn, để đặt cạnh tóm tắt của nguồn. Chạy trong trình duyệt, không gọi mạng.

// Chữ viết tắt có dấu chấm nhưng chưa hết câu
const ABBREVIATIONS = new Set(
  ("al p pp e.g eg i.e ie cf vs viz ca approx resp esp incl fig figs eq eqs ref refs sec ch chap no nos vol vols ed eds edn trans para paras " +
    "dr mr mrs ms prof st jr sr dept univ inc ltd co corp n.d art " +
    "tr cs ctv ts ths pgs gs bs cn ks tp q nxb vd tt stt").split(" "),
);

// Trích dẫn đặt sau dấu chấm vẫn thuộc câu trước: "…sleep.[3] Next", "…sleep. (Smith, 2020) Next"
const AFTER = String.raw`(?:\s?(?:\[\d[\d\s,;–-]*\]|\([^()]{0,200}\d{4}[a-z]?[^()]{0,40}\))(?=\s+["“‘(]?[\p{Lu}\d]|\s*$))*`;
const END = new RegExp(String.raw`([.?!…]+)["”’')\]]*${AFTER}(?=\s|$)`, "gu");

function endsSentence(text: string, at: number, marks: string, after: number): boolean {
  // Chữ tiếp theo viết thường thì chưa hết câu: "approx. ten", "“Why?” is a question"
  if (/^\s+\p{Ll}/u.test(text.slice(after, after + 40))) return false;
  // Còn một trích dẫn trong ngoặc rồi mới tới dấu câu: "“Why?” (Lee, 2020). Then"
  if (/^\s+[([][^()[\]]{1,200}[)\]]\s*[.,;]/.test(text.slice(after, after + 210))) return false;
  if (marks !== ".") return true;
  const word = text.slice(Math.max(0, at - 30), at).match(/[\p{L}\p{M}\d.]+$/u)?.[0] ?? "";
  if (/^\p{Lu}(?:\.\p{Lu})*$/u.test(word)) return false; // chữ cái đầu của tên: "J.", "A.N."
  return !ABBREVIATIONS.has(word.toLowerCase());
}

/** Câu (trong một đoạn văn) chứa đoạn chữ từ start tới end. */
export function sentenceAt(text: string, start: number, end: number): string {
  let from = 0;
  let to = text.length;
  for (const m of text.matchAll(END)) {
    const after = m.index + m[0].length;
    if (!endsSentence(text, m.index, m[1], after)) continue;
    // Dấu chấm nằm trong ngoặc chưa đóng: "(see Smith, 2020. Table 2)"
    const open = text.slice(from, m.index);
    if ((open.match(/\(/g)?.length ?? 0) > (open.match(/\)/g)?.length ?? 0) && !m[0].includes(")")) continue;
    if (after <= start) from = after;
    else if (after >= end) {
      to = after;
      break;
    }
  }
  return text.slice(from, to).replace(/\s+/g, " ").trim();
}

// Bản ghi hay dính hai câu: "…the intervention.Results showed…". Phải có 2 chữ thường, số hoặc ")" trước dấu chấm
const GLUED = /(?<=[\p{Ll}\d)]{2}[.?!])(?=\p{Lu}\p{Ll}+[\s:,])/gu;

/** Tách một đoạn văn thành từng câu, giữ nguyên chữ. */
export function splitSentences(paragraph: string): string[] {
  const text = paragraph.replace(GLUED, " ");
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(END)) {
    const after = m.index + m[0].length;
    if (!endsSentence(text, m.index, m[1], after)) continue;
    const open = text.slice(from, m.index);
    if ((open.match(/\(/g)?.length ?? 0) > (open.match(/\)/g)?.length ?? 0) && !m[0].includes(")")) continue;
    out.push(text.slice(from, after));
    from = after;
  }
  out.push(text.slice(from));
  return out.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
}
