// Bộ test cố định cho dòng kết luận chung của Reference Check. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeList } from "./list-summary";

test("Lỗi 2026-12-23: không tra được nguồn nào thì không được hiện ✓ xanh", () => {
  const s = summarizeList(["error", "error"]);
  assert.equal(s.level, "unknown");
  assert.equal(s.headline, "None of these references could be checked");
  assert.match(s.note ?? "", /Try again/);
  assert.equal(summarizeList(["error"]).headline, "This reference could not be checked");
});

test("Chỉ tra được một phần: cũng không hiện ✓ xanh, và nói rõ tra được bao nhiêu", () => {
  const s = summarizeList(["found", "found", "error"]);
  assert.equal(s.level, "caution");
  assert.equal(s.headline, "2 of 3 references checked");
});

test("Kết luận theo điều đáng lo nhất", () => {
  assert.equal(summarizeList(["found", "found"]).level, "clear");
  assert.equal(summarizeList(["found"]).headline, "1 reference checked");
  assert.equal(summarizeList(["found", "check"]).level, "caution");
  assert.equal(summarizeList(["found", "check", "not_found"]).level, "red");
  assert.equal(summarizeList(["retracted", "error"]).level, "red");
});

test("Có sách hay trang web không kiểm tra được: không hiện ✓ xanh, không đổ lỗi cho cơ sở dữ liệu", () => {
  const some = summarizeList(["found", "unsupported"]);
  assert.equal(some.level, "caution");
  assert.equal(some.headline, "1 of 2 references checked");
  const none = summarizeList(["unsupported"]);
  assert.equal(none.level, "unknown");
  assert.equal(none.note, undefined);
  assert.equal(summarizeList(["unsupported", "not_found"]).level, "red");
});
