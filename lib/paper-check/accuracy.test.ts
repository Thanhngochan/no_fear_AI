// 50 nguồn có thật và 10 nguồn tự đặt ra (fixtures/accuracy-*.txt), gom ngày 31/12/2026 để đo tỷ lệ báo nhầm.
// Ở đây chỉ kiểm tra phần đọc trích dẫn, không gọi mạng.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openAlexFirstAuthor } from "./first-author";
import { judgeIdMatch, judgeMatch, parseReference, sameSource } from "./references";
import { sourceType } from "./source-type";
import { splitEssay } from "./split-essay";

const list = (name: string) => readFileSync(new URL(`./fixtures/accuracy-${name}.txt`, import.meta.url), "utf8").trim().split("\n");
const real = list("real");
const find = (start: string) => parseReference(real.find((r) => r.startsWith(start))!);

test("Dán cả 60 nguồn vẫn ra đúng 60 nguồn, kể cả khi link kết thúc bằng dấu /", () => {
  const all = [...real, ...list("made-up")];
  assert.deepEqual(splitEssay(all.join("\n")).references, all);
});

test("Vancouver có et al.: họ không dính chữ viết tắt, số kỳ không bị đọc thành năm", () => {
  assert.equal(find("Page MJ").firstAuthor, "Page");
  const watson = find("Watson JD");
  assert.equal(watson.firstAuthor, "Watson");
  assert.equal(watson.year, 1953);
});

test("Sách kiểu MLA, sách tái bản, mục Wikipedia: đọc đúng tên", () => {
  assert.equal(find("Orwell").title, "Nineteen Eighty-Four");
  const beloved = parseReference("Morrison, Toni. Beloved. Alfred A. Knopf, 1987.");
  assert.equal(beloved.shortName, "Beloved");
  assert.equal(sourceType(beloved), "book");
  assert.equal(find("Norman").title, "The design of everyday things");
  assert.equal(find("Plagiarism").shortName, "Plagiarism");
});

test("Nhận đúng loại nguồn", () => {
  const types: [string, string][] = [
    ["Orwell", "book"], ["Norman", "book"], ["Bourdieu", "chapter"], ["Hall, S.", "chapter"], ["Plagiarism", "website"], ["Mozilla", "website"],
    ["Sinnott-Armstrong", "website"], ["Robinson", "website"], ["Quốc hội", "law"],
  ];
  for (const [start, type] of types) assert.equal(sourceType(find(start)), type, start);
  // Bài báo bịa không được nhận nhầm thành loại "không tra được"
  for (const start of ["Nguyen", "Johnson", "R. Patel", "Lee", "Osei"]) assert.equal(sourceType(parseReference(list("made-up").find((r) => r.startsWith(start))!)), null, start);
});

test("OpenAlex ghi họ trước hoặc có chữ viết tắt ở cuối", () => {
  const name = (display_name: string) => openAlexFirstAuthor([{ author: { display_name } }], "Language models are few-shot learners").firstAuthor;
  assert.equal(name("Brown, Tom B."), "Brown");
  assert.equal(name("Brown T B"), "Brown");
  assert.equal(name("Tom B. Brown"), "Brown");
});

test("DOI của báo cáo có tên rất dài: đúng nguồn, nhưng tên bịa thì vẫn bị báo", () => {
  const c = { doi: "10.59327/x", title: "IPCC, 2023: Climate Change 2023: Synthesis Report. Contribution of Working Groups I, II and III to the Sixth Assessment Report", year: 2023, firstAuthor: "Calvin" };
  assert.equal(judgeIdMatch(find("IPCC"), c).status, "found");
  assert.equal(judgeIdMatch(parseReference("IPCC. (2023). Climate change 2023: Ocean report. IPCC. https://doi.org/10.59327/x"), c).status, "check");
});

test("Chương sách được in lại: nói rõ năm trong trích dẫn có thể vẫn đúng", () => {
  const c = { doi: "10.1/x", title: "The Forms of Capital", year: 2002, firstAuthor: "Bourdıeu", type: "book-chapter" };
  const j = judgeMatch(find("Bourdieu"), c);
  assert.equal(j.status, "check");
  assert.ok(j.notes.some((n) => /later reprint/.test(n)));
  assert.ok(!j.notes.some((n) => /First author differs/.test(n)));
});

test("Chương viết về cuốn sách không được nhận là chính cuốn sách", () => {
  const about = { doi: "10.1/x", title: "Nineteen Eighty-Four", year: 1982, firstAuthor: "Hammond", type: "book-chapter" };
  assert.equal(sameSource(find("Orwell"), about, "check"), false);
});
