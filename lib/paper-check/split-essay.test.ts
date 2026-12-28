// Tách bài và danh sách nguồn. Quan trọng nhất: không câu nào của bài viết được lọt vào phần gửi đi. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { exampleEssay } from "./example-essay";
import { MAX_LIST_LENGTH, MAX_REFERENCES, splitReferences } from "./references";
import { EXAMPLE_LIST } from "./share-list";
import { batchText, MAX_SOURCES, pickSendable, splitEssay, toBatches } from "./split-essay";

const REFS = [
  "Smith, J., & Lee, K. (2020). Phones at bedtime. Journal A, 29(2), 44–59.",
  "Tran, H. (2017). No effect of phones. Journal A, 26(3), 20–28.",
  "World Health Organization. (2018). Sleep and health. WHO Press.",
];
const BODY = [
  "Phones and sleep",
  "Many students use phones in bed. Smith and Lee (2020) found that this delays sleep, and it is worse in winter.",
  "However, this is not what we found in our class, because they were older (Tran, 2017).",
  "Phones harm sleep in teenagers (Lee, 2019).",
];
const join = (...parts: (string | string[])[]) => parts.flat().join("\n");
// Đúng những gì sẽ rời khỏi trình duyệt
function sent(text: string, start?: number) {
  const s = splitEssay(text, start);
  const { send } = pickSendable(s.references);
  return toBatches(s.references, send).flatMap((b) => splitReferences(batchText(s.references, b)));
}

test("Mọi kiểu tiêu đề: tách đúng, chắc chắn, chỉ gửi danh sách nguồn", () => {
  const headings = [
    "References", "REFERENCES:", "Reference List", "Bibliography", "Works Cited", "5. References", "5 References", "V. References", "## **References**",
    "Tài liệu tham khảo", "TÀI LIỆU THAM KHẢO", "VI. TÀI LIỆU THAM KHẢO", "Danh mục tài liệu tham khảo:", "Tài liệu tham khảo".normalize("NFD"),
  ];
  for (const h of headings) {
    const s = splitEssay(join(BODY, h, REFS));
    assert.deepEqual([s.confidence, s.references, s.body.map((p) => p.text)], ["high", REFS, BODY], h);
    assert.deepEqual(sent(join(BODY, h, REFS)), REFS, h);
  }
  // Một câu có chữ "references" không phải là tiêu đề
  assert.equal(splitEssay(join("The references are good.", BODY)).start, null);
});

test("Mục lục có chữ References: lấy tiêu đề cuối cùng có nguồn phía dưới", () => {
  const toc = ["Contents", "1. Introduction", "References"];
  const s = splitEssay(join(toc, BODY, "References", REFS));
  assert.deepEqual([s.confidence, s.references], ["high", REFS]);
  assert.deepEqual(sent(join("Contents", "1. Introduction 1", "References 9", "Appendix 10", BODY, "References", REFS)), REFS);
  // Chỉ có trong mục lục, danh sách thật không có tiêu đề: phải hỏi, và không lẫn bài viết
  const bare = splitEssay(join(toc, BODY, REFS));
  assert.deepEqual([bare.confidence, bare.references], ["low", REFS]);
});

test("Mục Sources trong phụ lục không có nguồn nào: vẫn lấy mục References ở trên", () => {
  const s = splitEssay(join(BODY, "References", REFS, "Appendix A", "Survey text for students to answer.", "Sources", "Our own data collected in the classroom in May."));
  assert.deepEqual([s.confidence, s.references], ["high", REFS]);
});

test("Có tiêu đề, nguồn đầu tiên đúng dạng: vẫn chắc chắn dù phía dưới có dòng lạ, và dòng lạ không được gửi", () => {
  const text = join(BODY, "References", REFS[0], "Attention is all you need. NeurIPS.", BODY[1], BODY[2]);
  assert.equal(splitEssay(text).confidence, "high");
  assert.deepEqual(sent(text), [REFS[0]]);
});

test("Dừng ở Appendix / Phụ lục; phụ lục là bài viết, không gửi đi", () => {
  for (const h of ["Appendix A", "Appendices", "PHỤ LỤC 1", "VII. Phụ lục"]) {
    const s = splitEssay(join(BODY, "References", REFS, h, "Survey (Smith & Lee, 2020)."));
    assert.deepEqual(s.references, REFS, h);
    assert.equal(s.body.at(-1)!.text, "Survey (Smith & Lee, 2020).", h);
  }
});

test("Chỉ dán danh sách nguồn: chắc chắn, không có bài viết", () => {
  for (const text of [join(REFS), REFS.join("\n\n"), join("References", REFS), join("Here are some sources that you can use:", REFS), EXAMPLE_LIST]) {
    const s = splitEssay(text);
    assert.deepEqual([s.confidence, s.body], ["high", []], text.slice(0, 40));
  }
  assert.equal(sent(EXAMPLE_LIST).length, 4);
});

test("Không có tiêu đề: đoán đúng chỗ nhưng phải hỏi trước, và người dùng chọn lại được", () => {
  const text = join(BODY, REFS);
  const s = splitEssay(text);
  assert.deepEqual([s.confidence, s.start, s.references], ["low", BODY.length, REFS]);
  assert.deepEqual([splitEssay(text, BODY.length + 1).confidence, splitEssay(text, BODY.length + 1).references], ["high", REFS.slice(1)]);
  // Một câu ngắn không có dấu hiệu văn xuôi đứng trên danh sách cũng không được coi là nguồn
  const short = splitEssay(join(BODY[3], REFS));
  assert.deepEqual([short.confidence, short.references], ["low", REFS]);
});

test("Chỉ có bài viết, hoặc ô trống: không có gì để gửi", () => {
  for (const text of [join(BODY), "", "\n\n"]) {
    const s = splitEssay(text);
    assert.deepEqual([s.confidence, s.references, s.start], ["low", [], null]);
  }
});

test("Người dùng chọn nhầm dòng đầu bài: bộ lọc vẫn giữ các câu văn lại", () => {
  assert.deepEqual(sent(join(BODY, REFS), 0), REFS);
});

test("Lời cam đoan dưới danh sách nguồn không được gửi đi", () => {
  const s = splitEssay(join(BODY, "References", REFS, "I declare that this is my own work and that I have not copied."));
  assert.deepEqual([pickSendable(s.references).send, pickSendable(s.references).held], [[0, 1, 2], [3]]);
  // Chỉ gửi khi người dùng bấm cho phép đúng mục đó
  assert.deepEqual(pickSendable(s.references, new Set([3])).send, [0, 1, 2, 3]);
});

test("Nối lại nguồn bị ngắt giữa dòng, cả link", () => {
  const s = splitEssay(`References
Garcia, M., Lopez, P., & Ruiz, A. (2019). Screens after dark in a large sample of
teenagers. Journal of Sleep Research, 28(4), 1–12.
Smith, J., & Lee, K. (2020). Phones delay sleep.
Sleep Medicine, 12(3), 44–59. https://doi.org/10.1000/
xyz123
Tran, H. (2017). No effect of phones on sleep: A
Randomised Trial. Journal A, 26(3), 20–28.`);
  assert.deepEqual(s.references, [
    "Garcia, M., Lopez, P., & Ruiz, A. (2019). Screens after dark in a large sample of teenagers. Journal of Sleep Research, 28(4), 1–12.",
    "Smith, J., & Lee, K. (2020). Phones delay sleep. Sleep Medicine, 12(3), 44–59. https://doi.org/10.1000/xyz123",
    "Tran, H. (2017). No effect of phones on sleep: A Randomised Trial. Journal A, 26(3), 20–28.",
  ]);
});

test("IEEE: nguồn đánh số, bị ngắt dòng", () => {
  const s = splitEssay(`Deep nets work well [1], [2].
REFERENCES
[1] A. Vaswani et al., "Attention is all
you need," in Proc. NeurIPS, 2017,
pp. 5998–6008.
[2] Y. LeCun, Y. Bengio, and G. Hinton,
"Deep learning," Nature, vol. 521,
pp. 436–444, 2015.`);
  assert.deepEqual([s.confidence, s.references.length, s.body.length], ["high", 2, 1]);
});

test("Bài mẫu: hai thứ tiếng đều tách chắc chắn và chỉ gửi 4 nguồn", () => {
  for (const locale of ["en", "vi"] as const) {
    assert.equal(splitEssay(exampleEssay(locale)).confidence, "high");
    assert.deepEqual(sent(exampleEssay(locale)), EXAMPLE_LIST.split("\n"));
  }
});

test("Chia đợt 25, không vượt số ký tự máy chủ nhận, và máy chủ tách ra đúng từng nguồn", () => {
  const many = Array.from({ length: 40 }, (_, i) => `Smith, J. (${1980 + i}). Phones at bedtime, part ${i}. Journal A, 29(2), 44–59.`);
  const s = splitEssay(join("References", many));
  assert.deepEqual(toBatches(s.references, pickSendable(s.references).send).map((b) => b.length), [25, 15]);
  assert.deepEqual(sent(join("References", many)), many);
  const long = many.map((r) => r.replace("part", "a very long subtitle ".repeat(50) + "part"));
  const batches = toBatches(long, long.map((_, i) => i));
  assert.equal(batches.flat().length, 40);
  for (const b of batches) assert.ok(b.length <= MAX_REFERENCES && batchText(long, b).length <= MAX_LIST_LENGTH);
});

test("Quá 100 nguồn: phần thừa được báo lại, không lặng lẽ bỏ qua", () => {
  const many = Array.from({ length: 130 }, () => REFS[0]);
  const { send, over } = pickSendable(many);
  assert.deepEqual([send.length, over.length], [MAX_SOURCES, 30]);
});
