// Tách DOI ra khỏi những gì người dùng dán vào: "10.1038/abc", "doi:10.1038/abc",
// "https://doi.org/10.1038/abc", hoặc link bài báo có chứa DOI.
// DOI cũ (SICI) có thể chứa cả dấu < > nên chỉ dừng ở khoảng trắng và dấu nháy
const DOI_PATTERN = /10\.\d{4,9}\/[^\s"']+/i;

// Dài hơn thế này thì không phải DOI, và cắt bớt để chuỗi lạ không làm chậm các bước dưới
const MAX_DOI_LENGTH = 500;

export const MAX_QUERY_LENGTH = 300;

export function parseDoi(input: string): string | null {
  // Link kiểu https://doi.org/10.1000%2Fxyz. Chỉ giải mã từng cụm %XX, vì tên bài cũng có thể có dấu % ("99% accuracy")
  const text = input.trim().replace(/(?:%[0-9a-f]{2})+/gi, (code) => {
    try {
      return decodeURIComponent(code);
    } catch {
      return code;
    }
  });
  const match = text.match(DOI_PATTERN);
  if (!match) return null;
  // Bỏ dấu câu dính ở cuối (dấu chấm, phẩy, ngoặc đóng) và phần ?query / #anchor của link
  // "](" là chỗ nối chữ với link của markdown: [https://doi.org/10.1000/xyz](https://doi.org/10.1000/xyz?utm_source=...)
  let doi = match[0].slice(0, MAX_DOI_LENGTH).replace(/\]\(.*$/, "").replace(/[?#].*$/, "").replace(/&utm_.*$/i, "");
  // Ngoặc đóng ở cuối chỉ bỏ khi bị thừa, vì có DOI chứa ngoặc thật, ví dụ 10.1016/S0140-6736(97)11096-0
  for (let before = ""; before !== doi; ) {
    before = doi;
    doi = doi.replace(/(?<!;2-)\*+$|[.,;:}]+$/, "");
    if ((doi.endsWith(")") && count(doi, "(") < count(doi, ")")) || (doi.endsWith("]") && count(doi, "[") < count(doi, "]"))) doi = doi.slice(0, -1);
  }
  return doi.toLowerCase();
}

function count(text: string, ch: string) {
  return text.split(ch).length - 1;
}

// Dùng DOI trong đường dẫn API: giữ dấu "/", mã hoá các ký tự còn lại
export function doiPath(doi: string): string {
  return encodeURIComponent(doi).replace(/%2F/gi, "/");
}
