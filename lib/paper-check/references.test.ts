// Bộ test cố định cho tính năng kiểm tra cả danh sách tài liệu tham khảo. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { compareDetails, judgeIdMatch, judgeMatch, parseReference, splitReferences } from "./references";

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
  assert.deepEqual(compareDetails(ref, deepLearning)!.filter((r) => r.differs).map((r) => [r.field, r.cited, r.found]), [
    ["author", "Smith", "LeCun"],
    ["year", "2010", "2015"],
  ]);
});

test("So khớp mã: DOI có thật nhưng tên bài trong trích dẫn là bài khác", () => {
  const ref = parseReference(
    "LeCun, Y. (2015). Neural networks predict student exam results with 99% accuracy. Nature, 521, 436. https://doi.org/10.1038/nature14539",
  );
  const j = judgeIdMatch(ref, deepLearning);
  assert.equal(j.status, "check");
  assert.match(j.notes[0], /^DOI leads to a different paper/);
  assert.match(judgeIdMatch(ref, deepLearning, "vi").notes[0], /^DOI dẫn tới bài khác/);
  assert.deepEqual(compareDetails(ref, deepLearning), [
    { field: "title", cited: "Neural networks predict student exam results with 99% accuracy", found: "Deep learning", differs: true },
    { field: "author", cited: "LeCun", found: "LeCun", differs: false },
    { field: "year", cited: "2015", found: "2015", differs: false },
  ]);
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

const kasneci = "ChatGPT for good? On opportunities and challenges of large language models for education";

test("Lỗi 2026-12-23: tên bài có dấu ? ở giữa không bị cắt ngắn, ở mọi kiểu trích dẫn", () => {
  for (const raw of [
    `Kasneci, E., et al. (2023). ${kasneci}. Learning and Individual Differences, 103, 102274.`,
    `Kasneci E, Sessler K, Küchemann S, et al. ${kasneci}. Learn Individ Differ. 2023;103:102274.`,
    `Kasneci, E, Sessler, K & Kasneci, G 2023, '${kasneci}', Learning and Individual Differences, vol. 103.`,
    `Kasneci, E. et al. (2023) '${kasneci}', Learning and Individual Differences, 103, p. 102274.`,
  ]) {
    const ref = parseReference(raw);
    assert.equal(ref.title, kasneci, raw);
    assert.equal(ref.year, 2023, raw);
    const c = { doi: "10.1016/j.lindif.2023.102274", title: kasneci, year: 2023, firstAuthor: "Kasneci" };
    assert.equal(judgeMatch(ref, c).status, "found", raw);
  }
});

test("Dấu ? ở cuối tên bài: không lấy nhầm tên tạp chí hay kỷ yếu vào tên bài", () => {
  const title = (raw: string) => parseReference(raw).title;
  assert.equal(title("Lee, K. (2020). Do laptops help students learn? Nature, 521(7553), 436–444."), "Do laptops help students learn?");
  assert.equal(title("Lee, K. (2020). Do laptops help students learn? Journal of Learning. Advance online publication."), "Do laptops help students learn?");
  assert.equal(title("Lee, K. (2020). Do laptops help students learn? Computers & Education. https://doi.org/10.1/x"), "Do laptops help students learn?");
  assert.equal(title("Lee KT, Tran MJ. Do laptops help students learn? Comput Educ. 2020;12:1-9."), "Do laptops help students learn?");
  // Dấu ? nằm ở tên tạp chí phía sau thì không ảnh hưởng tới tên bài
  assert.equal(title("Lee, K. (2020). Laptops in the classroom. What Works? Magazine, 3, 1–9."), "Laptops in the classroom");
});

test("Không chắc phần sau dấu ? là gì: vẫn so được bằng phần trước dấu ?", () => {
  const ref = parseReference("Lee, K. (2020). Do laptops help students learn? Nature Medicine. Advance online publication.");
  assert.equal(judgeMatch(ref, { doi: "10.1/x", title: "Do laptops help students learn?", year: 2020, firstAuthor: "Lee" }).status, "found");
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

test("Bảng so sánh: lệch 1 năm không bị đánh dấu, chỉ dán DOI thì không có bảng", () => {
  const near = parseReference("LeCun, Y., Bengio, Y., & Hinton, G. (2016). Deep learning. Nature, 521(7553), 436–444.");
  assert.ok(compareDetails(near, deepLearning)!.every((r) => !r.differs));
  assert.equal(compareDetails(parseReference("https://doi.org/10.1038/nature14539"), deepLearning), undefined);
});

// ---------- Ngoặc kép trong tên bài ----------

// Mỗi trích dẫn được thử với cả ngoặc thẳng "..." và ngoặc cong “...”
const curly = (s: string) => s.replace(/(^|[\s'(])"(?=\S)/g, "$1“").replace(/"/g, "”");
function titles(cases: [reference: string, title: string][], quoted: boolean) {
  for (const [reference, title] of cases) {
    for (const [r, t] of [[reference, title], [curly(reference), curly(title)]]) {
      const ref = parseReference(r);
      assert.equal(ref.title, t, r);
      assert.equal(ref.quoted, quoted, r);
    }
  }
}

test("Ngoặc kép chỉ bao một phần tên bài: lấy cả tên, ngoặc ở đầu, giữa hay cuối", () => {
  const journal = "Journal of Applied Behavior Analysis, 7(3), 497.";
  const upper = 'The unsuccessful self-treatment of a case of "writer\'s block"';
  titles(
    [
      [`Upper, D. (1974). ${upper}. ${journal}`, upper],
      // Kiểu Mỹ: dấu chấm nằm trong ngoặc
      [`Upper, D. (1974). The unsuccessful self-treatment of a case of "writer's block." ${journal}`, upper],
      [`Upper, D. (1974). "Writer's block" and its self-treatment. ${journal}`, '"Writer\'s block" and its self-treatment'],
      [`Upper, D. (1974). "Writer's block": A case of self-treatment. ${journal}`, '"Writer\'s block": A case of self-treatment'],
      [`Upper, D. (1974). The case of "writer's block" in one patient. ${journal}`, 'The case of "writer\'s block" in one patient'],
      [`Upper, D. (1974). The "block" effect and the "boost" effect. ${journal}`, 'The "block" effect and the "boost" effect'],
      [`Upper, D. (1974). "Black lives matter", "me too" and hashtag activism. ${journal}`, '"Black lives matter", "me too" and hashtag activism'],
      [`Upper, D. (1974). "Fake news" in Vietnam. ${journal}`, '"Fake news" in Vietnam'],
      ['Shu, K. (2017). "Fake News" Detection on Social Media. SIGKDD Explorations, 19(1), 22-36.', '"Fake News" Detection on Social Media'],
      [`Upper, D. (1974). "I can't write. Help me": A qualitative study. ${journal}`, '"I can\'t write. Help me": A qualitative study'],
      [`Upper, D. (1974). What is "writer's block?" ${journal}`, 'What is "writer\'s block?"'],
      // Vancouver, và khi chỉ dán tên bài
      [`Upper D. ${upper}. J Appl Behav Anal. 1974;7(3):497.`, upper],
      ['Upper D. "Writer\'s block" in students: a review. J Appl Behav Anal. 1974;7(3):497.', '"Writer\'s block" in students: a review'],
      [upper, upper],
    ],
    false,
  );
});

test("Ngoặc bao trọn tên bài, bên trong còn ngoặc kép nữa", () => {
  const upper = 'The unsuccessful self-treatment of a case of "writer\'s block"';
  titles(
    [
      [`Upper, D 1974, '${upper}', Journal of Applied Behavior Analysis, vol. 7, no. 3, p. 497.`, upper],
      [`Upper, Dennis. "${upper}." Journal of Applied Behavior Analysis, vol. 7, no. 3, 1974, p. 497.`, upper],
      ['D. Upper, "The case of "writer\'s block" in one patient," J. Appl. Behav. Anal., vol. 7, no. 3, p. 497, 1974.', 'The case of "writer\'s block" in one patient'],
    ],
    true,
  );
});

test("Ngoặc bao trọn tên bài (MLA, Harvard, IEEE, Chicago): vẫn chỉ lấy phần trong ngoặc", () => {
  const t = "Attention is all you need";
  titles(
    [
      `Smith, John. "${t}." Nature, vol. 521, no. 3, 2020, pp. 1-9.`,
      `Smith, John. 2020. "${t}." Nature 521 (3): 1-9.`,
      `Smith, John "Jack". "${t}." Nature, vol. 521, 2020.`,
      `J. Smith, Jr., "${t}," Nature, vol. 3, 2020.`,
      `A. Smith and N. Lee, "${t}," in Proc. NeurIPS, 2020, pp. 5998-6008.`,
      `Smith, J. (2020). "${t}." Nature, 521(3), 1-9.`,
      `Smith, J. (2020) "${t}", Nature, 521(3), pp. 1-9.`,
      `Smith, J. (2020) "${t}" Nature, 521(3), pp. 1-9.`,
      `Smith, J. (2020) "${t}", eLife, 9, e123.`,
      `Smith, J. (2020) "${t}", in Lee, K. (ed.) Handbook of Attention. London: Sage, pp. 1-9.`,
      `Smith, J. (2020) "${t}", The Guardian, 3 May. Available at: https://example.com (Accessed: 3 May 2020).`,
      `Smith, J. (2020) "${t}", unpublished thesis. University of Sydney.`,
      `Smith, J 2020, "${t}", Nature, vol. 521, no. 3, pp. 1-9.`,
      `Smith, J 2020, '${t}', Nature, vol. 521, no. 3, pp. 1-9.`,
      `World Health Organization. "${t}." WHO, 2020.`,
      `Bộ Giáo dục và Đào tạo. "${t}." Hà Nội, 2020.`,
      `"${t}." Nature, vol. 521, 2020.`,
      `Smith, J. (2020). [Review of the book "${t}", by D. Lee]. Journal of Books, 3(1), 2.`,
    ].map((r): [string, string] => [r, t]),
    true,
  );
});
