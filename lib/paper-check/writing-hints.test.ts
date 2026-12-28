// "Bài này giúp bạn viết về gì": đúng nhãn, nguyên văn, và im lặng khi không chắc. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { splitSentences } from "./sentences";
import { MAX_HINTS, writingHints, type HintKind } from "./writing-hints";

// Quy tắc của nhãn đang tạm ẩn vẫn được test, để lúc bật lại không bị sai
const ALL = new Set<HintKind>();
const kinds = (...text: string[]) => writingHints(text, ALL).map((h) => h.kind);

test("Mỗi cụm từ ra đúng nhãn, câu giữ nguyên văn", () => {
  const cases: [string, string][] = [
    ["data", "Of the students asked, 42% had used a chatbot."],
    ["data", "We surveyed nurses in two hospitals (n = 210)."],
    ["data", "A sample of 72 older adults took part."],
    ["data", "In total, 390 women participants were selected."],
    ["cause", "The delay was caused by heavy rain."],
    ["cause", "The pandemic led to longer waiting times."],
    ["cause", "Many crops were lost due to flooding."],
    ["linked", "Short sleep was associated with lower grades."],
    ["linked", "Screen time was significantly correlated with lower scores."],
    ["result", "We found that feedback changed how students revise."],
    ["result", "The results showed that trust matters to buyers."],
    ["benefit", "School attendance improved after the meals began."],
    ["benefit", "Green spaces offer numerous benefits to city residents."],
    ["risk", "Night shifts increase the risk of heart disease."],
    ["risk", "Smoking is a risk factor for stroke."],
    ["risk", "The drug had adverse effects on sleep."],
    ["limitation", "A limitation of the study is its small size."],
    ["limitation", "The findings are limited by the short follow-up."],
  ];
  for (const [kind, sentence] of cases) assert.deepEqual(writingHints([sentence], ALL), [{ kind, sentence }], sentence);
});

test("Câu phủ định hoặc chưa rõ thì bỏ qua", () => {
  for (const s of [
    "Attendance did not improve and was not associated with meals.",
    "There was no evidence that screens were associated with poor sleep.",
    "The programme didn't show that scores improved.",
    "Diet was associated with a nonsignificant change in weight.",
    "Neither group improved after the course.",
    "The study failed to show that sleep improved.",
    "Results show conflicting effects on memory.",
  ])
    assert.deepEqual(kinds(s), [], s);
});

test("Mục tiêu, cách làm, câu hỏi và lời nhắc thoáng qua không phải là kết luận", () => {
  for (const s of [
    "This study investigates factors that are associated with burnout.",
    "We examined whether attendance improved.",
    "Risks of falling were assessed using a scale.",
    "This review summarises the adverse effects of caffeine.",
    "Main Outcomes and Measures: Any measure previously associated with burnout.",
    "Better training would result in improved care.",
    "We analysed 500 tweets associated with bullying.",
    "Participants were rated by three trained teachers.",
    "Villagers have a low awareness of the benefits of tourism.",
    "The method can be improved by adding more data.",
    "Limitations are discussed.",
  ])
    assert.deepEqual(kinds(s), [], s);
});

test("Không gắn nhãn ngược nghĩa: giảm rủi ro không phải là rủi ro", () => {
  assert.deepEqual(kinds("Exercise lowers the risk of heart disease."), []);
  assert.deepEqual(kinds("The vaccine reduced adverse events."), []);
  assert.deepEqual(kinds("Some argue that the benefits of its use are diminished by threats to privacy."), []);
});

test("Mức tin cậy 95% không phải là số liệu", () => {
  assert.deepEqual(kinds("Effects were estimated with 95% confidence intervals."), []);
  assert.deepEqual(kinds("The rate was 12% (95% CI 10 to 14)."), ["data"]);
});

test("Tối đa 4 nhãn, mỗi nhãn một câu, không lặp câu", () => {
  const hints = writingHints([
    "Results: Of 200 students, 42% slept badly. Another 10% slept well. Short sleep was associated with lower grades. The noise was caused by traffic.",
    "We found that naps help. Grades improved after the course. Noise increases the risk of stress.",
  ]);
  assert.equal(hints.length, MAX_HINTS);
  assert.deepEqual(hints.map((h) => h.kind), ["data", "cause", "linked", "result"]);
  assert.equal(hints[0].sentence, "Results: Of 200 students, 42% slept badly.");
  const both = writingHints(["Short sleep was associated with a 12% increase in risk of illness."]);
  assert.equal(both.length, 1);
});

test("Câu không còn nguyên văn thì không dùng; không khớp thì trả về rỗng", () => {
  assert.deepEqual(kinds("The rate grew by 12% when [formula] was large."), []);
  assert.deepEqual(kinds("The rate grew by 12% in the group that was…"), []);
  assert.deepEqual(kinds("Bài viết bàn về giáo dục ở Việt Nam."), []);
  assert.deepEqual(writingHints([]), []);
});

test("Tách câu: chữ viết tắt, số thập phân và hai câu dính nhau", () => {
  assert.deepEqual(splitSentences("Smith et al. found it (p < 0.05). It was large, e.g. in cities. Why? No one knows."), [
    "Smith et al. found it (p < 0.05).",
    "It was large, e.g. in cities.",
    "Why?",
    "No one knows.",
  ]);
  assert.deepEqual(splitSentences("They took the course.Results showed a change."), ["They took the course.", "Results showed a change."]);
  assert.deepEqual(splitSentences(""), []);
});

test("Nhãn Lợi ích đang tạm ẩn, các nhãn khác vẫn hiện", () => {
  const text = ["School attendance improved after the meals began. Night shifts increase the risk of heart disease."];
  assert.deepEqual(writingHints(text).map((h) => h.kind), ["risk"]);
  assert.deepEqual(writingHints(text, ALL).map((h) => h.kind), ["benefit", "risk"]);
});
