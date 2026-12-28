// Bài ẩn không được lẫn vào danh sách nổi bật (trang chủ, Guides)
import assert from "node:assert/strict";
import { test } from "node:test";
import { FEATURED_SLUGS, HIDDEN_SLUGS, HOME_GUIDES, isHiddenPost } from "./featured";

test("featured posts are never hidden, and the homepage has enough of them", () => {
  assert.deepEqual(FEATURED_SLUGS.filter(isHiddenPost), []);
  assert.ok(FEATURED_SLUGS.length >= HOME_GUIDES);
});

// Slug được ghép thẳng vào bộ lọc của PostgREST (lib/data.ts), nên chỉ được có chữ thường, số và gạch ngang
test("hidden slugs are plain slugs", () => {
  for (const slug of HIDDEN_SLUGS) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});
