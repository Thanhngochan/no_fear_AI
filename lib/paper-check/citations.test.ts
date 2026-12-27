// So trích dẫn trong bài với danh sách nguồn. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { matchCitations, splitDocument, splitList } from "./citations";

const SMITH = "Smith, J., & Lee, K. (2020). Phones at bedtime. Journal A, 29(2), 44–59.";
const GARCIA = "Garcia, M., Lopez, P., & Ruiz, A. (2019). Screens after dark. Journal A, 28(4), 1–12.";
const WHO = "World Health Organization. (2018). Sleep and health. WHO Press.";
const TRAN = "Tran, H. (2017). No effect of phones. Journal A, 26(3), 20–28.";

function run(text: string, list: string[]) {
  const r = matchCitations([{ text }], list);
  return {
    style: r.style,
    matched: r.matched,
    missing: r.missing.map((i) => i.label),
    check: r.check.map((i) => `${i.kind}: ${i.label}`),
    uncited: r.uncited.map((u) => u.entry.label),
    report: r,
  };
}

test("Bài đủ nguồn: không báo gì, ở cả hai cách viết", () => {
  const r = run("Smith and Lee (2020) agree (Garcia et al., 2019, p. 4; World Health Organization [WHO], 2018). The WHO (2018) says so. See Tran's (2017) work.", [SMITH, GARCIA, WHO, TRAN]);
  assert.deepEqual([r.style, r.missing, r.check, r.uncited], ["author-date", [], [], []]);
});

test("Hai cách viết cùng một nguồn chỉ đếm một lần", () => {
  assert.equal(run("(Smith & Lee, 2020). Smith and Lee (2020).", [SMITH]).report.cited, 1);
  assert.equal(run("(Ho & Le, 2020). Ho and Le (2020).", [SMITH]).report.missing[0].places.length, 2);
});

test("Trích dẫn không có trong danh sách và nguồn không được nhắc tới", () => {
  const r = run("Smith and Lee (2020) agree (Harrington & Okafor, 2022).", [SMITH, TRAN]);
  assert.deepEqual(r.missing, ["Harrington & Okafor, 2022"]);
  assert.deepEqual(r.uncited, ["Tran (2017)"]);
  assert.equal(r.report.missing[0].places[0].raw, "Harrington & Okafor, 2022");
});

test("Có chi tiết không khớp: năm, lỗi gõ, đồng tác giả, thứ tự tác giả, chữ cái sau năm", () => {
  assert.deepEqual(run("(Tran, 2018)", [TRAN]).check, ["year: Tran, 2018"]);
  assert.deepEqual(run("(Garcai et al., 2019)", [GARCIA]).check, ["spelling: Garcai et al., 2019"]);
  assert.deepEqual(run("(Vasvani, 2017)", ["Vaswani, A. (2017). Attention. Journal."]).check, ["spelling: Vasvani, 2017"]);
  assert.deepEqual(run("(Smith & Brown, 2020)", [SMITH]).check, ["coauthor: Smith & Brown, 2020"]);
  assert.deepEqual(run("(Lee & Smith, 2020)", [SMITH]).check, ["order: Lee & Smith, 2020"]);
  assert.deepEqual(run("(Tran, 2017a)", [TRAN]).check, ["letter: Tran, 2017a"]);
});

test("Nguồn khác năm đã được trích ở chỗ khác: trích dẫn còn lại là nguồn bị thiếu", () => {
  const r = run("(Tran, 2017) and later (Tran, 2021)", [TRAN]);
  assert.deepEqual([r.matched, r.missing, r.check], [1, ["Tran, 2021"], []]);
});

test("Hai nguồn cùng khớp một trích dẫn", () => {
  const list = ["Jones, A. (2010). A first. Journal C, 1, 1–2.", "Jones, B. (2010). A second. Journal C, 1, 3–4."];
  assert.deepEqual(run("Jones (2010) differs.", list).check, ["ambiguous: Jones, 2010"]);
  // "et al." chọn đúng nguồn có nhiều tác giả
  assert.deepEqual(run("(Smith et al., 2020)", [SMITH.replace("& Lee, K.", "Lee, K., & Ho, T."), "Smith, A. (2020). Alone. Journal."]).check, []);
});

test("Trích dẫn gián tiếp và trao đổi cá nhân không bị báo thiếu", () => {
  const r = run("Freud (1923, as cited in Tran, 2017) and (Vygotsky, 1978, as cited in Tran, 2017). (K. Lee, personal communication, May 3, 2020)", [TRAN]);
  assert.deepEqual([r.missing, r.check, r.matched], [[], [], 1]);
});

test("Năm và số đếm trong câu không bị coi là trích dẫn", () => {
  const r = run("In 2020, few slept (n = 1999). It ran (March 2020) and (2010–2015), see Table 2 (2020). (Tran, 2017)", [TRAN]);
  assert.deepEqual([r.missing, r.check, r.matched], [[], [], 1]);
  // Tên riêng kèm năm: vẫn báo, nhưng nói rõ là có thể chỉ là mốc thời gian
  assert.equal(run("The Paris Agreement (2015). (Tran, 2017)", [TRAN]).report.missing[0].sure, false);
});

test("Harvard không có dấu phẩy và ngoặc trong danh sách", () => {
  const r = run("Learning is social (Vygotsky 1978, p. 23; Kasneci et al. 2023).", [
    "Kasneci, E, Sessler, K & Kasneci, G 2023, 'ChatGPT for good? On opportunities', Learning, vol. 103.",
    "Vygotsky, LS 1978, Mind in society, Harvard University Press, Cambridge.",
  ]);
  assert.deepEqual([r.matched, r.missing, r.check, r.uncited], [2, [], [], []]);
});

test("Kiểu đánh số: khoảng số, số không có trong danh sách, nguồn không dùng", () => {
  const list = [1, 2, 3, 4, 5].map((n) => `[${n}] A. Author, "Title number ${n}," Nature, 2015.`);
  const r = run("Known [1], [2]–[3] and [7, p. 2].", list);
  assert.deepEqual([r.style, r.missing, r.report.uncited.map((u) => u.entry.number)], ["numeric", ["[7]"], [4, 5]]);
});

test("MLA: tác giả và số trang, hoặc nêu tên tác giả trong câu", () => {
  const r = run("Reading changes us (Woolf 45). Said argues that power matters (12). (Nobody 3)", [
    "Said, Edward. Orientalism. Pantheon, 1978.",
    "Woolf, Virginia. A Room of One's Own. Hogarth, 1929.",
    "Eliot, George. Middlemarch. Penguin, 1994.",
  ]);
  assert.deepEqual([r.style, r.missing, r.report.uncited.length], ["author-page", ["Nobody"], 1]);
});

test("Bài tiếng Việt: và cộng sự, tên đầy đủ, tên cơ quan có chữ thường", () => {
  const r = run("Theo Nguyễn Văn An (2020), sinh viên ngủ ít (Trần và cộng sự, 2019; Đỗ & Lê, 2021). Bộ Y tế (2022) khuyên ngủ đủ.", [
    "Bộ Y tế. (2022). Hướng dẫn giấc ngủ. NXB Y học.",
    "Đỗ, M., & Lê, T. (2021). Giấc ngủ sinh viên. Tạp chí Y, 2(1), 3–4.",
    "Nguyễn Văn An. (2020). Sinh viên và giấc ngủ. Tạp chí X, 1(1), 1–2.",
    "Trần, H., Lý, K., & Võ, P. (2019). Điện thoại ban đêm. Tạp chí Z, 3, 4.",
  ]);
  assert.deepEqual([r.matched, r.missing, r.check, r.uncited], [4, [], [], []]);
});

test("Không đọc được trích dẫn nào thì nói vậy, không báo cả danh sách là thừa", () => {
  const r = run("An essay with footnotes only.1 Nothing here.", [SMITH, TRAN]);
  assert.deepEqual([r.style, r.uncited], ["none", []]);
});

test("Tách bài: phần dưới mục References là danh sách, phụ lục vẫn là bài viết", () => {
  const doc = splitDocument(`Essay (Tran, 2017).\nReferences\n${SMITH}\n${TRAN}\nAppendix A\nSurvey (Smith & Lee, 2020).`);
  assert.deepEqual(splitList(doc.list!), [SMITH, TRAN]);
  assert.deepEqual(doc.body.map((p) => p.text), ["Essay (Tran, 2017).", "Appendix A", "Survey (Smith & Lee, 2020)."]);
  assert.equal(splitDocument("Essay without a list.").list, null);
});

test("Dán từ PDF: nối lại dòng bị ngắt trong bài và trong danh sách", () => {
  const doc = splitDocument(`Phones at night have been studied by many people, including Smith and
Lee (2020), who found that it delays sleep. Others disagree (Garcia et al.,
2019), and in a follow-up the authors tested 200 students over one se-
mester and found nothing.
References
Garcia, M., Lopez, P., Ruiz, A., Santos, B., Ortega, C., Molina, D., Navarro, E.,
Ibarra, F., & Campos, G. (2019). Screens after dark in a large sample. Journal of
Sleep Research, 28(4), 1–12.
Smith, J., & Lee, K. (2020). Phones delay sleep in adolescents: A randomised
Controlled Trial. Sleep Medicine, 12(3), 44–59.`);
  const list = splitList(doc.list!);
  assert.equal(list.length, 2);
  const r = matchCitations(doc.body, list);
  assert.deepEqual([r.matched, r.missing, r.check, r.uncited], [2, [], [], []]);
});

test("Danh sách dài không bị cắt", () => {
  const long = Array.from({ length: 200 }, (_, i) => `Author${String.fromCharCode(97 + (i % 26))}, B. (${1900 + (i % 100)}). ${"Long title ".repeat(12)}${i}. Journal.`);
  assert.equal(splitList(long.join("\n")).length, 200);
});
