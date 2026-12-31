// Dán nguyên văn cả câu trả lời của ChatGPT mà chị Lucy gửi ngày 2026-12-31: phải ra đúng 20 nguồn, 20 "Found".
// Bản ghi Crossref và OpenAlex của 20 bài được chép về cùng ngày (fixtures/), nên test chạy không cần mạng. Chạy: npm test
import { afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cite } from "./cite-all";
import { crossrefFirstAuthor } from "./first-author";
import { lookupReference, type RefResult } from "./reference-lookup";
import { judgeIdMatch, parseReference, splitReferences } from "./references";
import type { CrossrefWork, OpenAlexWork } from "./sources";
import { batchText, pickSendable, splitEssay, toBatches } from "./split-essay";

const read = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
const ANSWER = read("chatgpt-20-sources.md");
const RECORDS: Record<string, { crossref: CrossrefWork; openalex: OpenAlexWork }> = JSON.parse(read("chatgpt-20-records.json"));

const FAKE = String.raw`**21.** Harrow, P. T., & Lindqvist, M. (2021). Midnight prompting: Late-night chatbot use and essay originality in first-year accounting cohorts. *Journal of Digital Learning Habits, 7*(2), 88–104. [https://doi.org/10.1016/j.jdlh.2021.100233](https://doi.org/10.1016/j.jdlh.2021.100233?utm_source=chatgpt.com)

- Nguồn này không có thật.&#x20;

  PubMed+1

`;
const OUTRO = "## **Cách sử dụng 20 tài liệu này";

const realFetch = globalThis.fetch;
// Hai cơ sở dữ liệu giả, chỉ có 20 bài trên. Tìm theo tên thì trả về cả 20, để nguồn bịa có cơ hội khớp nhầm
function databases() {
  const all = Object.values(RECORDS);
  globalThis.fetch = (async (input: unknown) => {
    const { hostname, pathname } = new URL(String(input));
    const record = RECORDS[decodeURIComponent(pathname).replace(/^\/works\/(?:doi:)?/, "").toLowerCase()];
    if (hostname === "api.crossref.org") {
      if (pathname === "/works") return Response.json({ message: { items: all.map((r) => r.crossref) } });
      return record ? Response.json({ message: record.crossref }) : new Response(null, { status: 404 });
    }
    if (hostname === "api.openalex.org") {
      if (pathname === "/works") return Response.json({ results: all.map((r) => r.openalex) });
      return record ? Response.json(record.openalex) : new Response(null, { status: 404 });
    }
    return Response.json({ docs: [] });
  }) as typeof fetch;
}

// Đúng những gì máy chủ nhận được sau khi người dùng bấm "Kiểm tra"
function sent(text: string) {
  const split = splitEssay(text);
  const { send, held } = pickSendable(split.references);
  return { split, held, refs: toBatches(split.references, send).flatMap((b) => splitReferences(batchText(split.references, b))) };
}

let results: RefResult[] = [];
let withFake: string[] = [];
before(async () => {
  databases();
  withFake = sent(ANSWER.replace(OUTRO, FAKE + OUTRO)).refs;
  // Chạy cùng lúc: số lượt gọi mỗi giây đã được giữ trong sources.ts
  results = await Promise.all(withFake.map((r) => lookupReference(parseReference(r))));
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("Nguyên văn câu trả lời của ChatGPT: đúng 20 nguồn, không phải hỏi, không còn dòng thừa", () => {
  const { split, held, refs } = sent(ANSWER);
  assert.deepEqual([split.confidence, refs.length, held, split.body], ["high", 20, [], []]);
  assert.deepEqual(refs.map((r) => (parseReference(r).id as { doi: string }).doi), Object.keys(RECORDS));
  // Không còn dấu vết markdown, ghi chú, tên trang hay lời dẫn
  for (const r of refs) assert.doesNotMatch(r, /\*|\]\(|utm_|&#|&amp;|PubMed|Phân tích|Nghiên cứu|Nhóm|^\d+\./, r);
  // Bị mã hoá thêm một lần, hoặc xuống dòng kiểu Windows: vẫn vậy
  assert.deepEqual(sent(ANSWER.replace(/&/g, "&amp;")).refs, refs);
  assert.deepEqual(sent(ANSWER.replace(/\n/g, "\r\n")).refs, refs);
});

test("20 nguồn, 20 Found; thêm một nguồn bịa thì nguồn đó Not found", () => {
  assert.equal(results.length, 21);
  assert.deepEqual(results.slice(0, 20).map((r) => [r.status, r.match?.doi]), Object.keys(RECORDS).map((doi) => ["found", doi]));
  assert.match(withFake[20], /^Harrow, P\. T\./);
  assert.equal(results[20].status, "not_found");
});

test("Bài viết dài kèm danh sách của ChatGPT mà không có tiêu đề: vẫn phải hỏi, và không gửi bài viết", () => {
  const list = ANSWER.slice(ANSWER.indexOf("**1.** Vu"), ANSWER.indexOf(OUTRO));
  for (const essay of [
    "QQQ Mạng xã hội ảnh hưởng tới giấc ngủ của sinh viên (Huang, 2017).",
    "QQQ Mạng xã hội là một phần của đời sống sinh viên, và không phải ai cũng dùng giống nhau. ".repeat(30),
  ]) {
    const { split, refs } = sent(`${essay}\n\n${list}`);
    assert.equal(split.confidence, "low");
    assert.ok(!refs.join().includes("QQQ"));
  }
});

test("Tên bài hết bằng chữ viết tắt có dấu chấm: không nuốt luôn tên tạp chí", () => {
  const title = (rest: string) => parseReference(`Smith, J. (2017). ${rest}`).title;
  assert.equal(title("Perceived social isolation among young adults in the U.S. American Journal of Preventive Medicine, 53(1), 1–8."), "Perceived social isolation among young adults in the U.S");
  assert.equal(title("Depression among U.S. young adults. Depression and Anxiety, 33(4), 323–331."), "Depression among U.S. young adults");
  assert.equal(title("Sleep problems in U.S. Army veterans. Sleep, 33(4), 323–331."), "Sleep problems in U.S. Army veterans");
});

test("Tên người Việt viết không dấu bị tạp chí ghi đảo: đúng người thì Found, khác người thì vẫn báo", () => {
  const title = "Social media use and students' mental health";
  const author = [{ given: "Vu", family: "Thi Thuy Dung" }];
  const c = { doi: "10.1/x", title, year: 2024, ...crossrefFirstAuthor(author, title) };
  const status = (who: string) => judgeIdMatch(parseReference(`${who} (2024). ${title}. Journal A, 4(1), 1–9. https://doi.org/10.1/x`), c).status;
  assert.equal(status("Vu, T. T. D."), "found");
  assert.equal(status("Dung, V. T. T."), "found");
  assert.equal(status("Tran, T. T. D."), "check");
  assert.equal(status("Smith, J."), "check");
  // Tên nước ngoài không đi qua cách so này
  assert.deepEqual(crossrefFirstAuthor([{ given: "Paul", family: "Kross" }], title), { firstAuthor: "Kross" });
  // Trích dẫn để chép vẫn lấy tên của cơ sở dữ liệu, nên phải nhắc người dùng xem lại
  const work = { DOI: "10.1/x", type: "journal-article", title: [title], author, issued: { "date-parts": [[2024]] } } as CrossrefWork;
  const notes = (a: typeof author) => cite("apa", "10.1/x", { status: "ok", data: { ...work, author: a } }, { status: "missing" }, "vi")!.notes.join(" ");
  assert.match(notes(author), /đâu là họ trong tên: Vu Thi Thuy Dung/);
  assert.doesNotMatch(notes([{ given: "Thi Thuy Dung", family: "Vu" }]), /đâu là họ/);
});
