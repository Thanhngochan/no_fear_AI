// Bộ test cho file BibTeX nhập vào Zotero. Cách viết trong các mẫu này đã thử với bộ đọc BibTeX của Zotero. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { bibtexEntry, bibtexFile } from "./cite-bibtex";
import { cite } from "./cite-all";
import type { CrossrefWork, OpenAlexWork } from "./sources";

const none = { status: "missing" } as const;
const date = (y: number) => ({ "date-parts": [[y]] });
const ok = (doi: string, w: Partial<CrossrefWork>) => ({ status: "ok" as const, data: { DOI: doi, ...w } });

function entry(doi: string, w: Partial<CrossrefWork>): string {
  const e = bibtexEntry(doi, ok(doi, w), none);
  assert.ok(e);
  return e;
}
const article = (w: Partial<CrossrefWork> = {}): Partial<CrossrefWork> => ({
  type: "journal-article",
  title: ["Deep learning"],
  author: [{ given: "Yann", family: "LeCun" }, { given: "Yoshua", family: "Bengio" }],
  "container-title": ["Nature"],
  publisher: "Springer",
  volume: "521",
  issue: "7553",
  page: "436-444",
  issued: date(2015),
  ...w,
});

test("BibTeX, bài tạp chí: tên đầy đủ, đủ các trường, không ghi nhà xuất bản", () => {
  assert.equal(
    entry("10.1038/nature14539", article()),
    `@article{LeCun2015_nature14539,
  title = {Deep learning},
  author = {LeCun, Yann and Bengio, Yoshua},
  year = {2015},
  journal = {Nature},
  volume = {521},
  number = {7553},
  pages = {436--444},
  doi = {10.1038/nature14539}
}`,
  );
});

test("BibTeX, thiếu dữ liệu thì bỏ trường đó, không tự điền", () => {
  assert.equal(entry("10.1/bare", { type: "journal-article", title: ["Nothing else"] }), "@article{ref_bare,\n  title = {Nothing else},\n  doi = {10.1/bare}\n}");
  assert.equal(bibtexEntry("10.1/d", ok("10.1/d", { type: "dataset", title: ["Data"] }), none), null);
});

test("BibTeX, tên người: tổ chức không bị tách, Jr., họ có chữ and", () => {
  const e = entry("10.1/n", article({
    author: [
      { name: "World Health Organization" },
      { name: "Centers for Disease Control and Prevention" },
      { given: "Martin L.", family: "King", suffix: "Jr." },
      { given: "Hân", family: "Nguyễn Thị" },
    ],
  }));
  assert.ok(e.includes("author = {{World Health Organization} and {Centers for Disease Control and Prevention} and King, Jr., Martin L. and Nguyễn, Thị Hân},"), e); // họ và tên bị tách sai được ghép lại (vietnamese.ts)
  assert.match(entry("10.1/v", article({ author: [{ given: "Đức", family: "Đặng" }] })), /^@article\{Dang2015_v,/);
});

test("BibTeX, ký tự đặc biệt trong tên bài được viết lại, DOI thì để nguyên", () => {
  const e = entry("10.1002/a_b<1::AID>2--", article({ title: ["R&D: 50% of #1 a_b, <i>E. coli</i> p &lt; 0.05"], volume: undefined }));
  assert.ok(e.includes("title = {R\\&D: 50\\% of \\#1 a\\_b, E. coli p < 0.05},"), e);
  assert.ok(e.includes("doi = {10.1002/a_b<1::AID>2-{}-}"), e); // Zotero đọc lại thành "2--"
  assert.match(e, /^@article\{LeCun2015_ab1AID2--,/);
});

test("BibTeX, loại tài liệu: chương sách, hội nghị, sách, báo cáo, luận văn, arXiv", () => {
  const chapter = entry("10.1/ch", { type: "book-chapter", title: ["One"], editor: [{ given: "W", family: "Hudson" }], "container-title": ["Creating Australia"], publisher: "Allen & Unwin", "publisher-location": "Sydney", page: "23-38" });
  assert.match(chapter, /^@incollection\{Hudson_ch,/);
  assert.ok(chapter.includes("booktitle = {Creating Australia},") && chapter.includes("publisher = {Allen \\& Unwin},\n  address = {Sydney},"), chapter);
  assert.match(entry("10.1/c", { type: "proceedings-article", title: ["Two"] }), /^@inproceedings\{/);
  assert.match(entry("10.1/b", { type: "edited-book", title: ["Three"] }), /^@book\{/);
  const report = entry("10.1/r", { type: "report", title: ["Four"], publisher: "OECD" });
  assert.ok(report.startsWith("@techreport{") && report.includes("institution = {OECD}"), report);
  const thesis = (degree?: string[]) => entry("10.1/t", { type: "dissertation", title: ["Five"], degree, publisher: "UNSW" });
  assert.ok(thesis(["PhD"]).startsWith("@phdthesis{") && thesis(["PhD"]).includes("school = {UNSW}"));
  assert.match(thesis(["Master of Arts"]), /^@mastersthesis\{/);
  assert.match(thesis(), /^@thesis\{/); // không rõ loại thì không đoán

  const oa: OpenAlexWork = { display_name: "Attention Is All You Need", publication_year: 2025, authorships: [{ author: { display_name: "Ashish Vaswani" } }] };
  assert.equal(
    bibtexEntry("10.48550/arxiv.1706.03762", none, { status: "ok", data: oa }),
    "@misc{Vaswani2017_arXiv.1706.03762,\n  title = {Attention Is All You Need},\n  author = {Vaswani, Ashish},\n  year = {2017},\n  publisher = {arXiv},\n  doi = {10.48550/arXiv.1706.03762}\n}",
  );
});

test("File BibTeX: cùng nguồn với danh mục APA, bỏ nguồn bịa và bài bị rút, đếm đúng số nguồn bị bỏ", () => {
  const cited = (doi: string, w: Partial<CrossrefWork>) => ({
    citations: { apa: cite("apa", doi, ok(doi, w), none) ?? undefined },
    bibtex: bibtexEntry(doi, ok(doi, w), none) ?? undefined,
  });
  const file = bibtexFile([
    { status: "found", ...cited("10.1/z", article({ author: [{ given: "Z", family: "Zed" }] })) },
    { status: "check", ...cited("10.1/a", article({ author: [{ given: "A", family: "Adams" }] })) },
    { status: "check", ...cited("10.1/Z", article({ author: [{ given: "Z", family: "Zed" }] })) }, // trùng với nguồn đầu
    { status: "check" }, // DOI của một bài khác
    { status: "not_found" },
    { status: "retracted", ...cited("10.1/r", article()) }, // kể cả khi lỡ có dữ liệu
    { status: "error" },
  ]);
  assert.deepEqual({ ...file, text: undefined }, { text: undefined, count: 2, check: 1, leftOut: 4 });
  assert.deepEqual(file.text.match(/^@.*$/gm), ["@article{Adams2015_a,", "@article{Zed2015_Z,"]);
  assert.ok(file.text.endsWith("}\n"));
  assert.equal(bibtexFile([{ status: "not_found" }]).count, 0);
});
