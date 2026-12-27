// Các đoạn chữ của một trích dẫn (có đoạn in nghiêng) và cách chép chúng. Dùng chung cho mọi kiểu trích dẫn.

// Một đoạn chữ của trích dẫn; italic = in nghiêng
export type CitePart = { text: string; italic?: boolean };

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
export function citationsHtml(list: { parts: CitePart[] }[]): string {
  return list
    .map((c) => {
      const body = c.parts.map((p) => (p.italic ? `<i>${escapeHtml(p.text)}</i>` : escapeHtml(p.text))).join("");
      return `<p style="margin-left:36pt;text-indent:-36pt">${body}</p>`;
    })
    .join("");
}
