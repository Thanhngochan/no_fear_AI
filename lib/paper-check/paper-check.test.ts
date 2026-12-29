// Bộ test cố định của Paper Check. Chạy: npm test
// Mỗi lỗi đã sửa thì thêm một trường hợp vào đây để lỗi không quay lại.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDoi } from "./doi";
import { parsePaperId } from "./ids";
import { matchLevel, rankByTitle, titleSimilarity } from "./match";
import { buildReport } from "./analyze";
import { venueCase } from "./text";

// ---------- DOI ----------

test("DOI: dạng thường, link doi.org, có ngoặc thật", () => {
  assert.equal(parseDoi("10.1038/nature14539"), "10.1038/nature14539");
  assert.equal(parseDoi("https://doi.org/10.1038/NATURE14539"), "10.1038/nature14539");
  assert.equal(parseDoi("doi:10.1016/S0140-6736(97)11096-0."), "10.1016/s0140-6736(97)11096-0");
  assert.equal(parseDoi("(see 10.1038/nature14539)"), "10.1038/nature14539");
});

// ---------- arXiv (lỗi 2026-12-18: mã arXiv bị coi là tên bài, báo "No paper with this title") ----------

const ATTENTION = { kind: "arxiv", arxivId: "1706.03762", doi: "10.48550/arxiv.1706.03762" };

test("arXiv: arXiv:1706.03762 (Attention Is All You Need) được tra bằng DOI arXiv", () => {
  assert.deepEqual(parsePaperId("arXiv:1706.03762"), ATTENTION);
});

test("arXiv: các cách viết khác của cùng một mã", () => {
  for (const input of [
    "arxiv:1706.03762",
    "ARXIV: 1706.03762",
    "arXiv:1706.03762v7",
    "1706.03762",
    "1706.03762v5",
    "arxiv.org/abs/1706.03762",
    "arxiv.org/abs/1706.03762v7", // Lucy thử trên production 2026-12-18
    "https://arxiv.org/abs/1706.03762v7",
    "https://www.arxiv.org/pdf/1706.03762",
    "https://arxiv.org/pdf/1706.03762v5.pdf",
    "https://arxiv.org/html/1706.03762v7",
    "Vaswani, A., et al. (2017). Attention is all you need. arXiv:1706.03762.",
    "Vaswani et al. 2017, https://arxiv.org/abs/1706.03762",
    "(arXiv:1706.03762)",
  ]) {
    assert.deepEqual(parsePaperId(input), ATTENTION, input);
  }
});

test("arXiv: mã 4 chữ số (2007-2014) và mã kiểu cũ (trước 2007)", () => {
  assert.deepEqual(parsePaperId("arXiv:0704.0001"), { kind: "arxiv", arxivId: "0704.0001", doi: "10.48550/arxiv.0704.0001" });
  assert.deepEqual(parsePaperId("arXiv:hep-th/9901001v2"), {
    kind: "arxiv",
    arxivId: "hep-th/9901001",
    doi: "10.48550/arxiv.hep-th/9901001",
  });
  // Phần chuyên mục con (.GT) không thuộc mã
  assert.deepEqual(parsePaperId("https://arxiv.org/abs/math.GT/0309136"), {
    kind: "arxiv",
    arxivId: "math/0309136",
    doi: "10.48550/arxiv.math/0309136",
  });
});

test("arXiv: DOI arXiv dán trực tiếp vẫn là DOI", () => {
  assert.deepEqual(parsePaperId("10.48550/arXiv.1706.03762"), { kind: "doi", doi: "10.48550/arxiv.1706.03762" });
  assert.deepEqual(parsePaperId("https://doi.org/10.48550/arXiv.1706.03762"), { kind: "doi", doi: "10.48550/arxiv.1706.03762" });
});

test("arXiv: không nhận nhầm số khác hoặc tên bài", () => {
  for (const input of [
    "Attention is all you need",
    "1706.03762 is a famous paper", // mã không có tiền tố chỉ nhận khi đứng một mình
    "1713.03762", // tháng 13 không tồn tại
    "Revenue grew 2015.12345 percent",
    "12345678",
  ]) {
    assert.equal(parsePaperId(input), null, input);
  }
});

// ---------- PubMed (PMID) ----------

test("PMID: có tiền tố hoặc link PubMed", () => {
  const want = { kind: "pmid", pmid: "31978945" };
  for (const input of [
    "PMID: 31978945",
    "PMID:31978945",
    "pmid 31978945",
    "PMID31978945",
    "https://pubmed.ncbi.nlm.nih.gov/31978945/",
    "Zhu N, et al. N Engl J Med. 2020. PMID: 31978945",
  ]) {
    assert.deepEqual(parsePaperId(input), want, input);
  }
});

test("PMID: PMID: 9500320 (Lucy thử trên production 2026-12-18)", () => {
  assert.deepEqual(parsePaperId("PMID: 9500320"), { kind: "pmid", pmid: "9500320" });
});

test("PMID: DOI trong cùng trích dẫn được ưu tiên", () => {
  assert.deepEqual(parsePaperId("doi:10.1056/NEJMoa2001017. PMID: 31978945"), {
    kind: "doi",
    doi: "10.1056/nejmoa2001017",
  });
});

// ---------- So tên bài (PR #9: tên bịa không được hiện danh sách bài không liên quan) ----------

test("Tên bài: khớp đúng, gần giống, không liên quan", () => {
  assert.equal(matchLevel(titleSimilarity("attention is all you need", "Attention Is All You Need")), "match");
  assert.equal(
    matchLevel(
      titleSimilarity(
        "Vaswani, A. et al. (2017). Attention is all you need. Advances in Neural Information Processing Systems.",
        "Attention Is All You Need",
      ),
    ),
    "close", // dán cả trích dẫn: tên bài nằm trọn trong chuỗi nhập => "gần giống", người dùng tự đối chiếu
  );
  const { level } = rankByTitle("The effect of blue light glasses on exam anxiety in nursing students", [
    { title: "Deep learning" },
    { title: "Anxiety among nursing students during COVID-19: a cross-sectional survey" },
  ]);
  assert.equal(level, "none");
});

// ---------- Báo cáo cho bài arXiv (chỉ có dữ liệu OpenAlex, Crossref không có bản ghi) ----------

test("Báo cáo: DOI arXiv không có trong Crossref vẫn ra báo cáo, ghi rõ lý do", () => {
  const report = buildReport(
    "10.48550/arxiv.1706.03762",
    { status: "missing" },
    {
      status: "ok",
      data: {
        doi: "https://doi.org/10.48550/arxiv.1706.03762",
        display_name: "Attention Is All You Need",
        publication_year: 2017,
        type: "preprint",
        cited_by_count: 100000,
        primary_location: { source: { display_name: "arXiv (Cornell University)", type: "repository" } },
      },
    },
    { now: new Date("2026-12-18T00:00:00Z") },
  );
  assert.ok(report);
  assert.equal(report.paper.title, "Attention Is All You Need");
  assert.equal(report.overall.level, "caution"); // preprint: chưa bình duyệt
  const retraction = report.signals.find((s) => s.key === "retraction");
  assert.match(retraction?.details.join(" ") ?? "", /DataCite/);
  assert.equal(report.signals.find((s) => s.key === "review")?.title, "Preprint: not peer-reviewed.");
});

test("Báo cáo: bài chỉ có trong OpenAlex lấy tên tác giả từ OpenAlex, ghi chú nguồn tài trợ", () => {
  const report = buildReport(
    "10.48550/arxiv.1706.03762",
    { status: "missing" },
    {
      status: "ok",
      data: {
        display_name: "Attention Is All You Need",
        type: "conference-paper",
        authorships: [{ author: { display_name: "Ashish Vaswani" } }, { author: { display_name: "Noam Shazeer" } }],
        funders: [{ display_name: "Some Funder" }],
      },
    },
  );
  assert.ok(report);
  assert.equal(report.paper.authors, "Ashish Vaswani, Noam Shazeer");
  assert.equal(report.paper.type, "Conference paper");
  assert.match(report.signals.find((s) => s.key === "funding")?.details.join(" ") ?? "", /only from OpenAlex/);
});

test("Hiển thị: tên hội nghị viết thường được viết hoa, tên có chữ hoa giữ nguyên", () => {
  assert.equal(venueCase("neural information processing systems"), "Neural Information Processing Systems");
  assert.equal(venueCase("journal of the american medical association"), "Journal of the American Medical Association");
  assert.equal(venueCase("eLife"), "eLife");
  assert.equal(venueCase("PLOS ONE"), "PLOS ONE");
});

test("Hiển thị: bài arXiv đã gộp với bản NeurIPS hiện 'Conference paper' và tên hội nghị viết hoa", () => {
  const report = buildReport(
    "10.48550/arxiv.1706.03762",
    { status: "missing" },
    {
      status: "ok",
      data: {
        display_name: "Attention Is All You Need",
        type: "conference-paper",
        primary_location: { source: { display_name: "neural information processing systems", type: "conference" } },
      },
    },
  );
  assert.equal(report?.paper.type, "Conference paper");
  assert.equal(report?.paper.venue, "Neural Information Processing Systems");
});

// ---------- Thống kê (/admin/stats) ----------

test("Thống kê: cộng đúng lượt kiểm tra, 👍👎, chia sẻ và copy; bỏ dòng lạ", async () => {
  const { summarizeStats } = await import("./stats");
  const s = summarizeStats([
    { event: "check", input_kind: "doi", result: "red", n: "3" }, // Postgres trả bigint dạng chuỗi
    { event: "check", input_kind: "arxiv", result: "clear", n: 2 },
    { event: "helpful", input_kind: "doi", result: "red", n: 1 },
    { event: "not_helpful", input_kind: "title", result: "title_none", n: 4 },
    { event: "share", input_kind: "doi", result: "red", n: 1 },
    { event: "copy_apa", input_kind: "list", result: "clear", n: "2" },
    { event: "copy_apa", input_kind: "list", result: "red", n: 1 },
    { event: "copy_harvard", input_kind: "list", result: "clear", n: 1 },
    { event: "check", input_kind: "doi", result: "something-else", n: 9 },
  ]);
  assert.equal(s.checks, 5);
  assert.equal(s.helpful, 1);
  assert.equal(s.notHelpful, 4);
  assert.equal(s.shares, 1);
  assert.deepEqual(s.copies, { copy_apa: 3, copy_mla: 0, copy_harvard: 1, copy_harvard_one: 0 });
  assert.deepEqual(s.byKind.find((k) => k.kind === "arxiv"), { kind: "arxiv", checks: 2 });
  assert.deepEqual(s.byResult.map((r) => r.result), ["red", "clear", "title_none"]);
});
