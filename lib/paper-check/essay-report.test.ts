// Gộp kết quả tra nguồn với kết quả so trích dẫn. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { essayReport, type Results } from "./essay-report";
import { summarize } from "./list-summary";
import type { RefStatus } from "./reference-lookup";
import { splitEssay } from "./split-essay";

const REFS = [
  "Garcia, M. (2019). Screens after dark. Journal A, 28(4), 1–12.",
  "Smith, J., & Lee, K. (2020). Phones at bedtime. Journal A, 29(2), 44–59.",
  "Tran, H. (2017). No effect of phones. Journal A, 26(3), 20–28.",
];
const results = (...statuses: (RefStatus | "failed")[]): Results =>
  new Map(statuses.map((status, i) => [i, status === "failed" ? status : { raw: "", status, notes: [] }]));
function run(body: string, r: Results, refs = REFS) {
  const s = splitEssay([body, "References", ...refs].filter(Boolean).join("\n"));
  const report = essayReport(s.references, r, s.body);
  return { report, top: summarize(report, 0) };
}
const ALL = "Garcia (2019) saw it. Smith and Lee (2020) agree, e.g. in winter. Not all do (Tran, 2017).";

test("Mọi thứ đều ổn: dấu xanh, mỗi nguồn kèm đúng câu trích", () => {
  const { report, top } = run(ALL, results("found", "found", "found"));
  assert.deepEqual([report.toFix, top.level, top.headline], [0, "clear", "No problems found in what this site can check"]);
  assert.deepEqual(report.found.map((f) => f.sentences), [["Garcia (2019) saw it."], ["Smith and Lee (2020) agree, e.g. in winter."], ["Not all do (Tran, 2017)."]]);
});

test("Mục 8: một nguồn bịa, một bài bị rút, một trích dẫn thiếu, một nguồn chưa được trích", () => {
  const refs = [...REFS, "Wong, P. (2016). Never cited here. Journal A, 25(1), 1–9."];
  const { report, top } = run("Garcia (2019) saw it. Smith and Lee (2020) agree. Not all do (Tran, 2017). See Okafor (2021).", results("retracted", "not_found", "found", "found"), refs);
  assert.deepEqual([report.retracted.length, report.notFound.length, report.missing.length, report.uncited.length, report.toFix], [1, 1, 1, 1, 4]);
  assert.deepEqual(report.missing[0].sentences, ["See Okafor (2021)."]);
  assert.deepEqual([top.level, top.headline], ["red", "4 things to fix"]);
});

test("Nguồn không tìm thấy mà cũng chưa được trích chỉ tính là một chỗ", () => {
  const { report } = run("Garcia (2019) saw it. Smith and Lee (2020) agree.", results("found", "found", "not_found"));
  assert.deepEqual([report.toFix, report.notFound[0].uncited, report.uncited], [1, true, []]);
});

test("Chỉ dán danh sách nguồn: không so trích dẫn, không báo lỗi thiếu", () => {
  const { report, top } = run("", results("found", "found", "found"));
  assert.deepEqual([report.style, report.uncited, report.missing, top.level], [null, [], [], "clear"]);
});

test("2021a và 2021b: không chắc thì để người dùng tự xem", () => {
  const refs = ["Nguyen, A. (2021a). First title here. Journal A, 1, 2–3.", "Nguyen, A. (2021b). Second title here. Journal A, 1, 4–5."];
  const vague = run("Nguyen (2021) said so.", results("found", "found"), refs).report;
  assert.deepEqual([vague.details.map((d) => d.unsure), vague.uncited, vague.found.map((f) => f.sentences)], [[true], [], [[], []]]);
  const clear = run("Nguyen (2021b) said so. Then Nguyen (2021a) agreed.", results("found", "found"), refs).report;
  assert.deepEqual([clear.toFix, clear.found.map((f) => f.sentences)], [0, [["Then Nguyen (2021a) agreed."], ["Nguyen (2021b) said so."]]]);
});

test("IEEE: mỗi số nối với đúng nguồn", () => {
  const refs = ['[1] A. Vaswani et al., "Attention is all you need," in Proc. NeurIPS, 2017.', '[2] Y. LeCun, "Deep learning," Nature, vol. 521, 2015.'];
  const { report } = run("Nets work well [1]. They are deep [1], [2]. More [3].", results("found", "found"), refs);
  assert.deepEqual(report.found.map((f) => f.sentences), [["Nets work well [1].", "They are deep [1], [2]."], ["They are deep [1], [2]."]]);
  assert.deepEqual(report.missing.map((m) => m.issue.label), ["[3]"]);
});

test("Một đợt lỗi: giữ kết quả khác, không nói là không có lỗi", () => {
  const { report, top } = run(ALL, results("found", "failed", "error"));
  assert.deepEqual([report.found.length, report.unchecked, top.level, top.headline], [1, [1, 2], "unknown", "2 sources could not be checked yet"]);
});

test("Có loại không kiểm tra được, hoặc còn dòng chưa gửi: không hiện dấu xanh", () => {
  const { report, top } = run(ALL, results("found", "found", "unsupported"));
  assert.deepEqual([report.toFix, top.level], [0, "unknown"]);
  assert.equal(summarize(run(ALL, results("found", "found", "found")).report, 1).level, "unknown");
});

test("Bài chỉ có chú thích cuối trang: không báo cả danh sách là chưa được trích", () => {
  const { report } = run("An essay with footnotes only.1 ".repeat(10), results("found", "found", "found"));
  assert.deepEqual([report.style, report.uncited], ["none", []]);
});
