// Lấy câu chứa trích dẫn. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { sentenceAt } from "./sentences";

function check(text: string, cite: string, expected: string) {
  const at = text.indexOf(cite);
  assert.equal(sentenceAt(text, at, at + cite.length), expected);
}

test("Không cắt ở et al., p., e.g., số thập phân", () => {
  check("First. Garcia et al. (2019) found 3.5 hours, e.g. on Mondays (p. 4). Last.", "Garcia et al. (2019)", "Garcia et al. (2019) found 3.5 hours, e.g. on Mondays (p. 4).");
  check("Sleep matters. It drops by 0.5 hours (Smith et al., 2020, p. 12). Next.", "Smith et al., 2020", "It drops by 0.5 hours (Smith et al., 2020, p. 12).");
  check("One. Smith et al. Found it hard (Lee, 2020). Two.", "Lee, 2020", "Smith et al. Found it hard (Lee, 2020).");
  check("Many (approx. 40%) agree, i.e. most, cf. Fig. 2 (Lee, 2020). End.", "Lee, 2020", "Many (approx. 40%) agree, i.e. most, cf. Fig. 2 (Lee, 2020).");
});

test("Không cắt ở chữ cái đầu của tên và chức danh", () => {
  check("Why? Because J. K. Lee (2020) says so! Next.", "Lee (2020)", "Because J. K. Lee (2020) says so!");
  check("End. Dr. Smith (2020) saw it in the U.S. Census. Next.", "Smith (2020)", "Dr. Smith (2020) saw it in the U.S. Census.");
});

test("Tiếng Việt: cs., TP., số thập phân có dấu phẩy", () => {
  check("Câu đầu. Tại TP. HCM, Trần và cs. (2019) thấy 3,5 giờ. Câu sau.", "Trần và cs. (2019)", "Tại TP. HCM, Trần và cs. (2019) thấy 3,5 giờ.");
});

test("Trích dẫn đặt sau dấu chấm thuộc câu trước", () => {
  check("Nets work.[1] They are deep [2]. End.", "[1]", "Nets work.[1]");
  check("Nets work.[1] They are deep [2]. End.", "[2]", "They are deep [2].");
  check("People sleep less. (Smith, 2020) Others disagree.", "Smith, 2020", "People sleep less. (Smith, 2020)");
  check("Nets work. [1] shows that. End.", "[1]", "[1] shows that.");
  check("He asked “Why?” (Lee, 2020). Then left.", "Lee, 2020", "He asked “Why?” (Lee, 2020).");
});

test("Dấu chấm trong ngoặc, câu không có dấu chấm, xuống dòng", () => {
  check("It fell (see Smith, 2020. Table 2) by half. Next.", "Smith, 2020", "It fell (see Smith, 2020. Table 2) by half.");
  check("No stop here (Lee, 2020)", "Lee, 2020", "No stop here (Lee, 2020)");
  check("One. Two\n lines (Lee, 2020). Three.", "Lee, 2020", "Two lines (Lee, 2020).");
});
