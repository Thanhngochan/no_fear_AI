// Link chia sẻ Reference Check và danh sách mẫu "Try an example".
import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeList, encodeList, EXAMPLE_LIST, SHARE_PREFIX, shareLink, toolLink } from "./share-list";
import { MAX_LIST_LENGTH, parseReference, splitReferences } from "./references";

test("share link round-trips a reference list, including non-ASCII text", async () => {
  const list = "Nguyễn, T. (2020). Học máy cho người mới. Tạp chí Khoa học, 12(3), 1–10.\n" + EXAMPLE_LIST;
  const code = await encodeList(list);
  assert.match(code, /^1\.[A-Za-z0-9_-]+$/);
  assert.equal(await decodeList(code), list);
});

test("share link is shorter than the list it carries", async () => {
  const code = await encodeList(EXAMPLE_LIST);
  assert.ok(code.length < EXAMPLE_LIST.length, `${code.length} >= ${EXAMPLE_LIST.length}`);
});

test("shareLink always points to the Reference Check page with a #list= fragment", async () => {
  const url = await shareLink("https://www.no-fear.dev", EXAMPLE_LIST);
  assert.ok(url.startsWith("https://www.no-fear.dev/tools/reference-check" + SHARE_PREFIX));
  assert.equal(await decodeList(url.split(SHARE_PREFIX)[1]), EXAMPLE_LIST);
});

test("toolLink opens an empty Reference Check page in the reader's language, with no list in it", () => {
  assert.equal(toolLink("https://www.no-fear.dev"), "https://www.no-fear.dev/tools/reference-check");
  assert.equal(toolLink("https://www.no-fear.dev", "vi"), "https://www.no-fear.dev/vi/tools/reference-check");
});

test("broken or tampered share codes are rejected, not crashed on", async () => {
  for (const bad of ["", "1.", "2.abc", "1.!!!", "1.AAAA", "hello"]) {
    assert.equal(await decodeList(bad), null, bad);
  }
});

test("a share code that unpacks to more than the list limit is rejected", async () => {
  // Nén rất tốt (toàn chữ "a"), nhưng giải nén ra quá giới hạn MAX_LIST_LENGTH
  const huge = "a".repeat(MAX_LIST_LENGTH * 5);
  const bytes = new TextEncoder().encode(huge);
  const packed = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  let bin = "";
  for (const b of packed) bin += String.fromCharCode(b);
  const code = "1." + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  assert.equal(await decodeList(code), null);
});

test("example list splits into four references with the expected IDs", () => {
  const refs = splitReferences(EXAMPLE_LIST).map(parseReference);
  assert.equal(refs.length, 4);
  assert.equal(refs[0].id?.kind, "doi");
  assert.equal(refs[1].id?.kind, "arxiv");
  assert.equal(refs[2].id?.kind, "doi");
  assert.equal(refs[3].id, null);
  assert.match(refs[3].title ?? "", /^Midnight prompting: Late-night chatbot use/);
  assert.equal(refs[3].year, 2022);
});
