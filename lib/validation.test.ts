import assert from "node:assert/strict";
import { test } from "node:test";
import { COMMENT_MAX, commentSchema, REPLY_MAX, replySchema, threadSchema, validationMessage } from "./validation";

const uuid = "00000000-0000-4000-8000-000000000001";
const links = "https://a.example https://b.example https://c.example https://d.example";
const comment = (body: string) => commentSchema.safeParse({ postId: uuid, slug: "a", body });
const reply = (body: string) => replySchema.safeParse({ threadId: 1, body });
const thread = (t: object) => threadSchema.safeParse({ topic: "ai", title: "A good title", body: "Long enough body", ...t });

test("every error a reader can cause has its own Vietnamese message", () => {
  const failures = [
    comment("a"),
    comment("a".repeat(COMMENT_MAX + 1)),
    comment(links),
    reply("a"),
    reply("a".repeat(REPLY_MAX + 1)),
    reply(links),
    thread({ topic: "nope" }),
    thread({ title: "abc" }),
    thread({ title: "a".repeat(121) }),
    thread({ body: "short" }),
    thread({ body: "a".repeat(5001) }),
    thread({ body: links }),
  ];
  const seen = new Set<string>();
  for (const f of failures) {
    assert.equal(f.success, false);
    const vi = validationMessage(f.error!, "vi");
    assert.notEqual(vi, "Nội dung chưa hợp lệ. Bạn xem lại nhé.", validationMessage(f.error!, "en"));
    seen.add(vi);
  }
  assert.equal(seen.size, failures.length);
});
