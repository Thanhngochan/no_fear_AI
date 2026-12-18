// Bộ test cố định cho tính năng kiểm tra cả danh sách tài liệu tham khảo. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { judgeIdMatch, judgeMatch, parseReference, splitReferences } from "./references";

test("Tách danh sách: mỗi dòng một trích dẫn, bỏ tiêu đề và số thứ tự", () => {
  const list = `References
1. Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, L., & Polosukhin, I. (2017). Attention is all you need. Advances in Neural Information Processing Systems, 30.
2. LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539
[3] A. Vaswani et al., "Attention is all you need," in Proc. NeurIPS, 2017, pp. 5998–6008.`;
  const refs = splitReferences(list);
  assert.equal(refs.length, 3);
  assert.ok(refs[0].startsWith("Vaswani, A."));
  assert.ok(refs[2].startsWith("A. Vaswani"));
});

test("Tách danh sách: trích dẫn bị ngắt dòng khi dán từ PDF được nối lại", () => {
  const list = `LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553),
436–444. https://doi.org/10.1038/nature14539
Zhu, N., Zhang, D., Wang, W., et al. (2020). A novel coronavirus from patients with pneu-
monia in China, 2019. New England Journal of Medicine, 382(8), 727–733.`;
  const refs = splitReferences(list);
  assert.equal(refs.length, 2);
  assert.match(refs[0], /521\(7553\), 436–444\. https/);
  assert.match(refs[1], /with pneumonia in China/);
});

test("Tách danh sách: các khối cách nhau bằng dòng trống", () => {
  const refs = splitReferences("Smith, J. (2020). A study of\nsomething important. Journal X.\n\nLee, K. (2019). Another\nstudy title here. Journal Y.");
  assert.deepEqual(refs, [
    "Smith, J. (2020). A study of something important. Journal X.",
    "Lee, K. (2019). Another study title here. Journal Y.",
  ]);
});

test("Đọc trích dẫn APA", () => {
  const r = parseReference(
    "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539",
  );
  assert.equal(r.firstAuthor, "LeCun");
  assert.equal(r.year, 2015);
  assert.equal(r.title, "Deep learning");
  assert.deepEqual(r.id, { kind: "doi", doi: "10.1038/nature14539" });
});

test("Đọc trích dẫn APA có dấu hỏi và ngày tháng", () => {
  const r = parseReference(
    "Bender, E. M., Gebru, T., McMillan-Major, A., & Shmitchell, S. (2021, March). On the dangers of stochastic parrots: Can language models be too big? In Proceedings of FAccT (pp. 610–623).",
  );
  assert.equal(r.firstAuthor, "Bender");
  assert.equal(r.year, 2021);
  assert.equal(r.title, "On the dangers of stochastic parrots: Can language models be too big?");
});

test("Đọc trích dẫn IEEE (tên bài trong ngoặc kép)", () => {
  const r = parseReference('A. Vaswani et al., "Attention is all you need," in Proc. NeurIPS, 2017, pp. 5998–6008.');
  assert.equal(r.firstAuthor, "Vaswani");
  assert.equal(r.year, 2017);
  assert.equal(r.title, "Attention is all you need");
});

test("Đọc trích dẫn Vancouver", () => {
  const r = parseReference(
    "Zhu N, Zhang D, Wang W, Li X, Yang B, Song J, et al. A novel coronavirus from patients with pneumonia in China, 2019. N Engl J Med. 2020;382(8):727-33.",
  );
  assert.equal(r.firstAuthor, "Zhu");
  assert.equal(r.year, 2020);
  assert.equal(r.title, "A novel coronavirus from patients with pneumonia in China, 2019");
});

test("Đọc trích dẫn có mã arXiv", () => {
  const r = parseReference("Vaswani, A., et al. (2017). Attention is all you need. arXiv:1706.03762.");
  assert.equal(r.id?.kind, "arxiv");
  assert.equal(r.title, "Attention is all you need");
  assert.equal(r.year, 2017);
});

const deepLearning = { doi: "10.1038/nature14539", title: "Deep learning", year: 2015, firstAuthor: "LeCun", journal: "Nature" };

test("So khớp: tên ngắn 'Deep learning' trong trích dẫn đầy đủ vẫn ra đúng bài", () => {
  const ref = parseReference("LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444.");
  assert.equal(judgeMatch(ref, deepLearning).status, "found");
});

test("So khớp: tên bài bịa không được coi là tìm thấy", () => {
  const ref = parseReference(
    "Nguyen, T., & Smith, R. (2021). Blue light glasses reduce exam anxiety in nursing students: A randomized trial. Journal of Nursing Education, 60(4), 201–209.",
  );
  assert.equal(
    judgeMatch(ref, { doi: "10.1/x", title: "Anxiety among nursing students during COVID-19", year: 2021, firstAuthor: "Tran" }).status,
    "not_found",
  );
});

test("So khớp: đúng tên bài nhưng sai năm và tác giả thì cần kiểm tra lại", () => {
  const ref = parseReference("Smith, J. (2010). Deep learning. Nature, 521, 436–444.");
  const j = judgeMatch(ref, deepLearning);
  assert.equal(j.status, "check");
  assert.equal(j.notes.length, 2);
});

test("So khớp mã: DOI có thật nhưng tên bài trong trích dẫn là bài khác", () => {
  const ref = parseReference(
    "LeCun, Y. (2015). Neural networks predict student exam results with 99% accuracy. Nature, 521, 436. https://doi.org/10.1038/nature14539",
  );
  const j = judgeIdMatch(ref, deepLearning);
  assert.equal(j.status, "check");
  assert.match(j.notes[0], /different paper/);
});

test("So khớp mã: DOI và tên bài khớp nhau", () => {
  const ref = parseReference("LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature. https://doi.org/10.1038/nature14539");
  assert.equal(judgeIdMatch(ref, deepLearning).status, "found");
});

test("Đọc trích dẫn Harvard (năm không có dấu chấm sau ngoặc) và MLA", () => {
  const h = parseReference("Vaswani, A. et al. (2017) Attention is all you need. In: Advances in Neural Information Processing Systems 30.");
  assert.equal(h.title, "Attention is all you need");
  assert.equal(h.year, 2017);
  const m = parseReference('Vaswani, Ashish, et al. "Attention Is All You Need." Advances in Neural Information Processing Systems, vol. 30, 2017.');
  assert.equal(m.title, "Attention Is All You Need");
  assert.equal(m.firstAuthor, "Vaswani");
  assert.equal(m.year, 2017);
});

test("mapLimit giữ đúng thứ tự và không chạy quá giới hạn", async () => {
  const { mapLimit } = await import("./reference-lookup");
  let running = 0;
  let peak = 0;
  const out = await mapLimit([5, 1, 4, 2, 3], 2, async (n) => {
    running++;
    peak = Math.max(peak, running);
    await new Promise((r) => setTimeout(r, n));
    running--;
    return n * 10;
  });
  assert.deepEqual(out, [50, 10, 40, 20, 30]);
  assert.ok(peak <= 2);
});
