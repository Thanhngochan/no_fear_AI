// Chữ hoa trong tên bài kiểu MLA. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { titleCase } from "./title-case";

const to = (s: string, language?: string) => titleCase(s, language).text;

test("MLA: viết hoa từ chính, viết thường mạo từ, giới từ dài hay ngắn và liên từ", () => {
  assert.equal(to("Toxicity of nitrite to three species of freshwater invertebrates"), "Toxicity of Nitrite to Three Species of Freshwater Invertebrates");
  assert.equal(to("Learning With and Without AI"), "Learning with and without AI"); // tên bài viết theo kiểu khác cũng đổi lại
  assert.equal(to("ChatGPT for good? On opportunities and challenges"), "ChatGPT for Good? On Opportunities and Challenges");
  assert.equal(to("What are we waiting for"), "What Are We Waiting For"); // từ cuối luôn viết hoa
  assert.equal(to("DEEP LEARNING FOR SCHOOLS IN CHINA"), "Deep Learning for Schools in China");
});

test("MLA: từ ghép có gạch nối, chữ viết tắt, họ có từ nối, chữ Latin", () => {
  assert.equal(to("An in-depth, state-of-the-art review of e-learning"), "An In-Depth, State-of-the-Art Review of E-Learning");
  assert.equal(to("Vitamin A, mRNA and p53 in children's health"), "Vitamin A, mRNA and p53 in Children's Health");
  assert.equal(to("The work of van der Waals on gases"), "The Work of van der Waals on Gases");
  assert.equal(to("Growth of Escherichia coli in vitro under stress"), "Growth of Escherichia coli in vitro under Stress");
});

test("MLA: tên không phải tiếng Anh giữ nguyên, tên tiếng Việt viết hoa toàn bộ thì về chữ thường", () => {
  const french = "L'éducation des enfants dans les écoles";
  assert.equal(to(french), french);
  assert.equal(to("Historia de la lengua", "es"), "Historia de la lengua");
  assert.equal(to("ẢNH HƯỞNG CỦA MẠNG XÃ HỘI Ở VIỆT NAM"), "Ảnh hưởng của mạng xã hội ở Việt Nam");
  assert.equal(to("Ảnh hưởng của mạng xã hội"), "Ảnh hưởng của mạng xã hội");
});

test("MLA: từ vừa là giới từ vừa là liên từ thì báo để người dùng xem lại, không báo khi rõ ràng", () => {
  assert.deepEqual(titleCase("Sleep after school and scaling up").unsure, ["after"]);
  assert.deepEqual(titleCase("Deep learning in schools").unsure, []);
  assert.equal(titleCase("Deep learning").recased, false);
  assert.equal(titleCase("DEEP LEARNING FOR SCHOOLS").recased, true);
});
