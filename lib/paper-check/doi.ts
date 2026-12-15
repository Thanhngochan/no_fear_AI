// Tách DOI ra khỏi những gì người dùng dán vào: "10.1038/abc", "doi:10.1038/abc",
// "https://doi.org/10.1038/abc", hoặc link bài báo có chứa DOI.
// DOI cũ (SICI) có thể chứa cả dấu < > nên chỉ dừng ở khoảng trắng và dấu nháy
const DOI_PATTERN = /10\.\d{4,9}\/[^\s"']+/i;

export const MAX_QUERY_LENGTH = 300;

export function parseDoi(input: string): string | null {
  let text = input.trim();
  try {
    // Link kiểu https://doi.org/10.1000%2Fxyz
    text = decodeURIComponent(text);
  } catch {
    // Chuỗi có dấu % lạ: giữ nguyên
  }
  const match = text.match(DOI_PATTERN);
  if (!match) return null;
  // Bỏ dấu câu dính ở cuối (dấu chấm, phẩy, ngoặc đóng) và phần ?query / #anchor của link
  let doi = match[0].replace(/[?#].*$/, "").replace(/[.,;:\]}]+$/, "");
  // Ngoặc đóng ở cuối chỉ bỏ khi bị thừa, vì có DOI chứa ngoặc thật, ví dụ 10.1016/S0140-6736(97)11096-0
  while (doi.endsWith(")") && count(doi, "(") < count(doi, ")")) doi = doi.slice(0, -1).replace(/[.,;:]+$/, "");
  return doi.toLowerCase();
}

function count(text: string, ch: string) {
  return text.split(ch).length - 1;
}

// Dùng DOI trong đường dẫn API: giữ dấu "/", mã hoá các ký tự còn lại
export function doiPath(doi: string): string {
  return encodeURIComponent(doi).replace(/%2F/gi, "/");
}
