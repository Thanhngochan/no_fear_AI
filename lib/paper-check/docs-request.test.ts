// Yêu cầu từ thanh bên Google Docs. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { isSidebarOrigin, readDocsRequest } from "./docs-request";

const REF = "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444.";
const read = (body: unknown) => readDocsRequest(JSON.stringify(body));

test("Chỉ nhận yêu cầu từ thanh bên của Apps Script", () => {
  assert.equal(isSidebarOrigin("https://n-abc123xyz-0lu-script.googleusercontent.com"), true);
  for (const origin of [
    null,
    "null",
    "https://www.no-fear.dev",
    "http://n-abc-0lu-script.googleusercontent.com",
    "https://n-abc-0lu-script.googleusercontent.com.evil.com",
    "https://evil.com/#-script.googleusercontent.com",
    "https://evilgoogleusercontent.com",
  ]) {
    assert.equal(isSidebarOrigin(origin), false, String(origin));
  }
});

test("Bỏ số thứ tự, giữ nguyên thứ tự và số lượng trích dẫn", () => {
  const input = read({ references: [`1. ${REF}`, `[2]  ${REF}\n`], locale: "vi" });
  assert.deepEqual(input, { references: [REF, REF], locale: "vi", version: 1 });
  assert.equal(read({ references: [REF] })?.locale, "en");
});

test("Từ chối nội dung sai định dạng hoặc quá dài", () => {
  assert.equal(readDocsRequest("không phải JSON"), null);
  assert.equal(read({ references: [] }), null);
  assert.equal(read({ references: REF }), null);
  assert.equal(read({ references: [REF], locale: "fr" }), null);
  assert.equal(read({ references: Array(26).fill(REF) }), null);
  assert.equal(read({ references: ["x".repeat(3001)] }), null);
  assert.equal(read({ references: Array(10).fill("x".repeat(2900)) }), null);
});
