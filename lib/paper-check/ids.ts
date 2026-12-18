// Nhận diện những gì người dùng dán vào ô Paper Check: DOI, mã arXiv hoặc mã PubMed (PMID).
// Trả về null nếu không phải mã nào: khi đó trang sẽ tìm theo tên bài.
// Thứ tự: DOI trước (chính xác nhất), rồi arXiv, rồi PMID.
import { parseDoi } from "./doi";

export type PaperId =
  | { kind: "doi"; doi: string }
  | { kind: "arxiv"; arxivId: string; doi: string }
  | { kind: "pmid"; pmid: string };

// Mã arXiv kiểu mới (từ 2007): YYMM.NNNN (2007-2014) hoặc YYMM.NNNNN (từ 2015), có thể kèm phiên bản v2, v3...
const NEW_ID = String.raw`(\d{2}(?:0[1-9]|1[0-2])\.\d{4,5})(?:v\d+)?`;
// Mã kiểu cũ (trước 2007): chuyên mục/YYMMNNN, ví dụ hep-th/9901001, math.GT/0309136 hoặc cond-mat.mes-hall/0102536
const OLD_ID = String.raw`([a-z]+(?:-[a-z]+)?)(?:\.[a-z]+(?:-[a-z]+)?)?\/(\d{2}(?:0[1-9]|1[0-2])\d{3})(?:v\d+)?`;
const ID = String.raw`(?:${NEW_ID}|${OLD_ID})`;

// "arXiv:1706.03762" ở bất kỳ đâu trong chuỗi (kể cả trong một trích dẫn đầy đủ)
const ARXIV_PREFIXED = new RegExp(String.raw`\barxiv\s*:\s*${ID}(?!\w|\.\d)`, "i");
// Link arxiv.org/abs/..., /pdf/..., /html/... (có hoặc không có https://, www., đuôi .pdf)
const ARXIV_URL = new RegExp(String.raw`\barxiv\.org\/(?:abs|pdf|html)\/${ID}(?:\.pdf)?(?!\w|\.\d)`, "i");
// Chỉ có mã kiểu mới, đứng một mình (ví dụ "1706.03762"). Không nhận mã đứng giữa câu
// vì dãy số dạng 1234.5678 có thể là thứ khác.
const ARXIV_BARE = new RegExp(String.raw`^${NEW_ID}$`, "i");

// PMID: "PMID: 31978945", "PMID31978945" hoặc link pubmed.ncbi.nlm.nih.gov/31978945.
// Không nhận một dãy số đứng một mình vì không phân biệt được với số khác.
const PMID_PREFIXED = /\bpmid\s*:?\s*(\d{1,9})\b/i;
const PMID_URL = /\b(?:pubmed\.ncbi\.nlm\.nih\.gov|ncbi\.nlm\.nih\.gov\/pubmed)\/(\d{1,9})\b/i;

function fromMatch(m: RegExpMatchArray): PaperId {
  // m[1] = mã kiểu mới; m[2] + m[3] = chuyên mục + số của mã kiểu cũ (bỏ phần .GT như arXiv làm)
  const arxivId = m[1] ?? `${m[2].toLowerCase()}/${m[3]}`;
  // arXiv cấp DOI dạng 10.48550/arXiv.<mã>, không kèm phiên bản. Viết thường cho khớp parseDoi.
  return { kind: "arxiv", arxivId, doi: `10.48550/arxiv.${arxivId}`.toLowerCase() };
}

export function parsePaperId(input: string): PaperId | null {
  const text = input.trim();

  const doi = parseDoi(text);
  if (doi) return { kind: "doi", doi };

  const arxiv = text.match(ARXIV_PREFIXED) ?? text.match(ARXIV_URL) ?? text.match(ARXIV_BARE);
  if (arxiv) return fromMatch(arxiv);

  const pmid = text.match(PMID_PREFIXED) ?? text.match(PMID_URL);
  if (pmid && Number(pmid[1]) > 0) return { kind: "pmid", pmid: String(Number(pmid[1])) };

  return null;
}

export function arxivUrl(arxivId: string) {
  return `https://arxiv.org/abs/${arxivId}`;
}

export function pubmedUrl(pmid: string) {
  return `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
}
