// Các đoạn chữ của một trích dẫn (có đoạn in nghiêng) và cách chép chúng. Dùng chung cho mọi kiểu trích dẫn.

// Một đoạn chữ của trích dẫn; italic = in nghiêng
export type CitePart = { text: string; italic?: boolean };

// Một nguồn viết theo một kiểu. Kiểu nào cũng trả về đúng dạng này, nên danh mục và các nút không cần biết là kiểu gì.
export type Citation = {
  doi: string; // "" = không có DOI
  parts: CitePart[]; // dòng trong danh mục
  sort: string; // khoá xếp ABC
  inText: string; // trích dẫn trong bài, ví dụ "(LeCun, Bengio & Hinton 2015)"
  notes: string[]; // phần còn thiếu và điều người dùng cần tự xem lại
};

// Gộp các đoạn liền nhau cùng kiểu chữ cho gọn
export function mergeParts(parts: CitePart[]): CitePart[] {
  const out: CitePart[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (prev && Boolean(prev.italic) === Boolean(p.italic)) prev.text += p.text;
    else out.push(p.italic ? { text: p.text, italic: true } : { text: p.text });
  }
  return out;
}

// ---------- Dùng khi copy ----------

export function citationText(c: { parts: CitePart[] }): string {
  return c.parts.map((p) => p.text).join("");
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// HTML để dán vào Word / Google Docs vẫn giữ chữ nghiêng và thụt dòng treo (hanging indent)
// heading: tên danh mục đứng giữa dòng đầu ("Works Cited" của MLA)
export function citationsHtml(list: { parts: CitePart[] }[], heading?: string): string {
  const top = heading ? `<p style="text-align:center">${escapeHtml(heading)}</p>` : "";
  return top + list
    .map((c) => {
      const body = c.parts.map((p) => (p.italic ? `<i>${escapeHtml(p.text)}</i>` : escapeHtml(p.text))).join("");
      return `<p style="margin-left:36pt;text-indent:-36pt">${body}</p>`;
    })
    .join("");
}
