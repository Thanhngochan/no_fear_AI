import assert from "node:assert/strict";
import { test } from "node:test";
import { unglue } from "./glued-path";

test("Link dính chữ mở đúng trang, địa chỉ khác giữ nguyên", () => {
  assert.equal(unglue("/tools/reference-checkThanks"), "/tools/reference-check");
  assert.equal(unglue("/tools/reference-checkL%C6%B0u"), "/tools/reference-check");
  assert.equal(unglue("/quiz."), "/quiz");
  for (const ok of ["/", "/quiz", "/tools", "/tools/reference-check", "/quiz/opengraph-image", "/tools/reference-check/abc", "/abc"]) assert.equal(unglue(ok), null);
});
