import test from "node:test";
import assert from "node:assert/strict";
import { QUIZ, scoreGrid } from "./quiz";

test("mỗi câu đố có ba nguồn, đúng một nguồn tự đặt ra, nguồn thật có ghi chú", () => {
  for (const round of QUIZ) {
    assert.equal(round.length, 3);
    assert.equal(round.filter((s) => !s.doi).length, 1);
    for (const s of round) assert.equal(Boolean(s.doi), Boolean(s.note));
  }
});

test("vị trí đáp án thay đổi giữa các câu", () => {
  assert.equal(new Set(QUIZ.map((r) => r.findIndex((s) => !s.doi))).size, 3);
});

test("ô vuông khoe điểm", () => {
  assert.equal(scoreGrid([true, false, true]), "🟩🟥🟩");
});
