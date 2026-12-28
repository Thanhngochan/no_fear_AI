// Lời hứa "Your essay is never sent": đoạn văn trong bài không được lọt vào phần gửi đi. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { isProse, looksLikeReference, onlyReferences } from "./only-references";

const REFERENCES = [
  "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444.",
  "van der Berg, J. (2019). Another study title here. Journal Y, 2(1), 3–8.",
  "Kozulin, A 1993, 'Literature as a psychological tool', Educational Psychologist, vol. 28.",
  "Zhu N, Zhang D, Wang W, et al. A novel coronavirus from patients with pneumonia in China, 2019. N Engl J Med. 2020;382(8):727-33.",
  '[3] A. Vaswani et al., "Attention is all you need," in Proc. NeurIPS, 2017, pp. 5998–6008.',
  "Woolf, Virginia. A Room of One's Own. Hogarth, 1929.",
  "Smith, J. (n.d.). Webpage. Site.",
];
// Tên tổ chức hoặc tên bài đứng đầu: chỉ nhận khi nằm dưới mục References
const LISTED_ONLY = [
  "World Health Organization. (2022). Sleep guidelines. WHO Press.",
  "World Health Organization 2022, Sleep guidelines, WHO Press, Geneva.",
  "Bộ Y tế. (2022). Hướng dẫn giấc ngủ. NXB Y học.",
  "UNSW Sydney n.d., How to cite, https://www.student.unsw.edu.au/harvard",
];
const ESSAY = [
  "Smith (2020) argues that sleep matters for every student.",
  "However, Smith, J. and his team did not agree with this in 2020, because the sample was small.",
  "In 2020, many students reported bad sleep (Smith, 2020; Lee, 2019).",
  "World Health Organization (2022) guidelines say children need ten hours.",
  "I declare that this assignment is my own work, dated 3 May 2020.",
  "This article explains why sleep matters. It is useful because it has a large sample from 2020.",
  "Climate, Economy and growth. In 2020, the economy fell and this was a problem that we could not avoid.",
  "Theo Nguyễn (2020), sinh viên ngủ ít và học kém hơn.",
];

test("Trích dẫn thật được gửi, câu văn trong bài thì không", () => {
  for (const r of REFERENCES) assert.equal(looksLikeReference(r, false), true, r);
  for (const r of LISTED_ONLY) assert.equal(looksLikeReference(r, true), true, r);
  for (const e of ESSAY) for (const inList of [true, false]) assert.equal(looksLikeReference(e, inList), false, e);
});

test("Đoạn bôi đen ngoài mục References bị xét chặt hơn", () => {
  const text = "Hanoi 2020. The city was quiet.";
  assert.equal(onlyReferences([{ text, inList: false }]).send.length, 0);
  // Thiếu inList (Code.gs bản cũ) thì cũng xét chặt
  assert.equal(onlyReferences([{ text }]).send.length, 0);
  const mixed = [...ESSAY, REFERENCES[0]].map((t) => ({ text: t, inList: false }));
  assert.deepEqual(onlyReferences(mixed).send.map((i) => i.text), [REFERENCES[0]]);
});

test("Câu văn lẫn trong danh sách không bị tính là một nguồn", () => {
  assert.equal(isProse(ESSAY[4]), true);
  assert.equal(isProse("Privacy Act 1988 (Cth)."), false);
});
