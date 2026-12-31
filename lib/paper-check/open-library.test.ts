// Tra sách trong Open Library. Dữ liệu mẫu chép từ openlibrary.org/search.json ngày 2026-12-27. Chạy: npm test
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { judgeBook } from "./open-library";
import { lookupReference } from "./reference-lookup";
import { parseReference } from "./references";
import type { OpenLibraryBook } from "./sources";

const book = (key: string, title: string, author_name: string[], publish_year: number[], subtitle?: string): OpenLibraryBook => ({
  key: `/works/${key}`, title, subtitle, author_name, publish_year, first_publish_year: publish_year[0],
});
const SAPIENS = [
  book("OL17075811W", "Sapiens", ["Yuval Noah Harari"], [2011, 2013, 2014, 2015, 2098], "A Brief History of Humankind"),
  book("OL43336900W", "Sapiens", ["Yuval Noah Harari"], [2015]),
  book("OL20196515W", "Sapiens/Homo Deus box set", ["Yuval Noah Harari"], [2017]),
];
const WEAPONS = [book("OL17840708W", "Weapons of Math Destruction", ["Cathy O'Neil"], [2016, 2017, 2018, 2020])];
const PSYCHOLOGY = [
  book("OL14859351W", "Psychology", ["David G. Myers"], [1986, 2008]),
  book("OL20833041W", "Psychology", ["David G. Myers", "C. Nathan DeWall"], [2017, 2020]),
];
const KAHNEMAN = [
  book("OL36840673W", "Thinking, Fast and Slow... in 30 Minutes", ["30 Minute Expert Summary Staff", "Daniel Kahneman"], [2012]),
  book("OL15992072W", "Thinking, Fast and Slow", ["Daniel Kahneman"], [2011, 2012]),
];
const judge = (raw: string, books: OpenLibraryBook[], sure = true) => judgeBook(parseReference(raw), books, sure);

test("Sách thật: đúng tên, tác giả, năm thì là Found, kèm link tới đúng cuốn", () => {
  const r = judge("Harari, Y. N. (2014). Sapiens: A brief history of humankind. Harvill Secker.", SAPIENS)!;
  assert.equal(r.status, "found");
  assert.equal(r.links[0].url, "https://openlibrary.org/works/OL17075811W");
  assert.match(r.notes[0], /Sapiens: A Brief History of Humankind, by Yuval Noah Harari, first published in 2011/);
  assert.equal(judge("Harari, Y. N. (2014). Sapiens. Harvill Secker.", SAPIENS)?.status, "found");
  assert.equal(judge("Myers, D. G., & DeWall, C. N. (2021). Psychology (13th ed.). Worth.", PSYCHOLOGY)?.status, "found");
  assert.equal(judge("Kahneman, D. (2011). Thinking, fast and slow. Penguin.", KAHNEMAN)?.links[0].url, "https://openlibrary.org/works/OL15992072W");
});

test("Open Library không ghi phụ đề: vẫn Found, nhưng nhắc tự xem phụ đề", () => {
  const r = judge("O'Neil, C. (2016). Weapons of math destruction: How big data increases inequality and threatens democracy. Crown.", WEAPONS)!;
  assert.equal(r.status, "found");
  assert.match(r.notes[1], /subtitle/);
});

test("Tên chính hai từ, Open Library thiếu phụ đề: đúng cả năm thì Found, lệch năm thì Check this", () => {
  const porter = [book("OL2W", "Competitive advantage", ["Michael E. Porter"], [1985, 1998])];
  const ref = "Porter, M. E. (1985). Competitive advantage: Creating and sustaining superior performance. Free Press.";
  assert.equal(judge(ref, porter)?.status, "found");
  assert.equal(judge(ref.replace("1985", "2003"), porter)?.status, "check");
});

test("Phụ đề bịa, năm sai: Check this", () => {
  const fake = judge("Harari, Y. N. (2014). Sapiens: How chatbots changed the classroom. Harvill Secker.", SAPIENS)!;
  assert.equal(fake.status, "check");
  assert.match(fake.notes[1], /subtitle differs/);
  // Tên chính quá chung nên không đủ để tin phụ đề
  assert.equal(judge("Myers, D. G. (2017). Psychology: Learning with chatbots. Worth.", PSYCHOLOGY)?.status, "check");
  const year = judge("Harari, Y. N. (2003). Sapiens: A brief history of humankind. Harvill Secker.", SAPIENS)!;
  assert.equal(year.status, "check");
  assert.match(year.notes[1], /no edition from 2003/);
});

test("Tác giả khác hoặc tên khác: không nhận", () => {
  assert.equal(judge("Smith, J. (2014). Sapiens: A brief history of humankind. Penguin.", SAPIENS), null);
  assert.equal(judge("Ari, Y. (2014). Sapiens: A brief history of humankind. Penguin.", SAPIENS), null); // "Harari" có chứa "ari"
  assert.equal(judge("Harari, Y. N. (2014). Artificial minds in the classroom. Penguin.", SAPIENS), null);
  assert.equal(judge("Sapiens: A brief history of humankind. (2014). Penguin.", SAPIENS), null);
});

test("Tác giả là tổ chức, hoặc tên Việt viết liền", () => {
  const manual = [book("OL36510999W", "Publication Manual of the American Psychological Association, Fifth Edition", ["American Psychological Association"], [2001])];
  const r = judge("American Psychological Association. (2020). Publication manual of the American Psychological Association (7th ed.).", manual)!;
  assert.equal(r.status, "check"); // Open Library chỉ có bản 2001
  const vn = [book("OL1W", "Phương pháp nghiên cứu khoa học", ["Nguyễn Văn Tuấn"], [2018])];
  assert.equal(judge("Nguyễn Văn Tuấn. (2018). Phương pháp nghiên cứu khoa học. Nhà xuất bản Tổng hợp.", vn)?.status, "found");
});

// ---------- Cả quá trình tra ----------

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
function databases({ crossref = [], openAlex = [], books = [] }: { crossref?: object[] | number; openAlex?: object[]; books?: OpenLibraryBook[] | number }) {
  const calls: string[] = [];
  globalThis.fetch = (async (input: unknown) => {
    const { hostname, pathname } = new URL(String(input));
    calls.push(`${hostname}${pathname}`);
    if (hostname === "openlibrary.org") return typeof books === "number" ? new Response(null, { status: books }) : Response.json({ docs: books });
    if (hostname === "api.openalex.org") return pathname === "/works" ? Response.json({ results: openAlex }) : new Response(null, { status: 404 });
    if (typeof crossref === "number") return new Response(null, { status: crossref });
    if (pathname === "/works") return Response.json({ message: { items: crossref } });
    const work = crossref.find((w) => decodeURIComponent(pathname).endsWith((w as { DOI: string }).DOI));
    return work ? Response.json({ message: work }) : new Response(null, { status: 404 });
  }) as typeof fetch;
  return calls;
}
const look = (raw: string) => lookupReference(parseReference(raw));
const SAPIENS_REF = "Harari, Y. N. (2014). Sapiens: A brief history of humankind. Harvill Secker.";

test("Lỗi 2026-12-27: Sapiens khớp nhầm một chương năm 2022, giờ lấy cuốn sách trong Open Library", async () => {
  const chapter = {
    DOI: "10.12987/9780300268461-084", title: ["Sapiens: A Brief History of Humankind"], type: "book-chapter",
    author: [{ family: "Harari", given: "Yuval Noah" }], issued: { "date-parts": [[2022]] }, "container-title": ["Sunday Best"],
  };
  const calls = databases({ crossref: [chapter], books: SAPIENS });
  const r = await look(SAPIENS_REF);
  assert.equal(r.status, "found");
  assert.equal(r.match, undefined);
  assert.equal(r.book, true); // để danh mục nhắc tự thêm sách
  assert.equal(r.citations, undefined);
  assert.ok(!calls.includes("api.crossref.org/works")); // có trong Open Library rồi thì không tìm trong Crossref
});

test("Open Library chỉ khớp một phần: vẫn hỏi Crossref, và chỉ hỏi Open Library một lần", async () => {
  const calls = databases({ books: SAPIENS });
  assert.equal((await look("Harari, Y. N. (2003). Sapiens: A brief history of humankind. Harvill Secker.")).status, "check");
  assert.equal(calls.filter((c) => c === "openlibrary.org/search.json").length, 1);
  assert.ok(calls.includes("api.crossref.org/works"));
});

test("Trang web: OpenAlex đã trả lời thì không tìm trong Crossref", async () => {
  const calls = databases({});
  assert.equal((await look("Mayo Clinic. (2023). Sleep: The foundation for healthy habits. https://www.mayoclinic.org/healthy-lifestyle")).status, "unsupported");
  assert.deepEqual(calls, ["api.openalex.org/works"]);
});

const MADE_UP = "Tran, L. (2022). Prompt fatigue among nursing cohorts. Computers & Education, 188, 104561.";

test("Crossref không trả lời: vẫn dựa vào OpenAlex, nhưng nói rõ chưa tra được ở Crossref", async () => {
  databases({ crossref: 500 });
  const r = await look(MADE_UP);
  assert.equal(r.status, "not_found");
  assert.match(r.notes[0], /found in OpenAlex\.$/);
  assert.match(r.notes[1], /^Crossref did not answer in time/);
  databases({ crossref: 500, books: [] });
  assert.match((await look(SAPIENS_REF)).notes[0], /not found in OpenAlex or Open Library,/);
});

test("Hết giờ dành cho Crossref: không gọi nữa. Cả hai nơi đều trả lời: không có ghi chú", async () => {
  let calls = databases({});
  const late = await lookupReference(parseReference(MADE_UP), "en", Date.now() - 1);
  assert.equal(late.status, "not_found");
  assert.deepEqual(calls, ["api.openalex.org/works"]);
  calls = databases({});
  const both = await look(MADE_UP);
  assert.match(both.notes[0], /found in Crossref or OpenAlex\.$/);
  assert.ok(!both.notes.some((n) => /did not answer/.test(n)));
});

test("Crossref trả lời quá chậm thì không chờ quá hạn", async () => {
  databases({});
  const fast = globalThis.fetch;
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    if (String(input).includes("api.crossref.org")) await new Promise((r) => setTimeout(r, 400));
    return fast(input as string, init);
  }) as typeof fetch;
  const start = Date.now();
  const r = await lookupReference(parseReference(MADE_UP), "en", start + 100);
  assert.ok(Date.now() - start < 350);
  assert.equal(r.status, "not_found");
  assert.match(r.notes[1], /^Crossref did not answer/);
});

test("Không có trong Open Library, hoặc Open Library lỗi: vẫn là không kiểm tra được, không phải Not found", async () => {
  databases({ books: [] });
  assert.equal((await look(SAPIENS_REF)).status, "unsupported");
  databases({ books: 500 });
  assert.equal((await look(SAPIENS_REF)).status, "unsupported");
});

test("Nhà xuất bản lạ: đúng cả tên, tác giả, năm mới là Found, lệch thì Check this, không thấy thì Not found", async () => {
  const ref = "Freire, P. (2000). Pedagogy of the oppressed. Continuum.";
  const books = [book("OL1870556W", "Pedagogy of the Oppressed", ["Paulo Freire"], [1967, 2000])];
  databases({ books });
  assert.equal((await look(ref)).status, "found");
  databases({ books });
  const r = await look(ref.replace("2000", "2012"));
  assert.equal(r.status, "check");
  assert.match(r.notes[1], /If you meant a journal article, we did not find one/);
  assert.deepEqual(r.compare?.map((c) => [c.field, c.cited, c.found, c.differs]), [
    ["title", "Pedagogy of the oppressed", "Pedagogy of the Oppressed", false],
    ["author", "Freire", "Paulo Freire", false],
    ["year", "2012", "1967–2000", true],
  ]);
  databases({ books: [] });
  assert.equal((await look(ref)).status, "not_found");
});

test("Lỗi 2026-12-27: sách của Zuboff (nhà xuất bản lạ) bị ghép với bài điểm sách của người khác", async () => {
  const review = { doi: "https://doi.org/10.1080/1", display_name: "The age of surveillance capitalism: the fight for a human future at the new frontier of power", publication_year: 2019, type: "article", authorships: [{ author: { display_name: "William Shandler" } }] };
  databases({ openAlex: [review], books: [book("OL18201749W", "The Age of Surveillance Capitalism", ["Shoshana Zuboff"], [2018, 2019, 2020], "The Fight for a Human Future at the New Frontier of Power")] });
  const r = await look("Zuboff, S. (2019). The age of surveillance capitalism: The fight for a human future at the new frontier of power. PublicAffairs.");
  assert.equal(r.status, "found");
  assert.match(r.notes[0], /Shoshana Zuboff/);
});

test("Bài báo thì không hỏi Open Library, dù tên trùng một cuốn sách", async () => {
  const calls = databases({ books: KAHNEMAN });
  const r = await look("Kahneman, D. (2011). Thinking, fast and slow. Journal of Decision Studies, 12(3), 201–219.");
  assert.equal(r.status, "not_found");
  assert.ok(!calls.some((c) => c.startsWith("openlibrary.org")));
});

test("OpenAlex đã chắc chắn thì không tìm trong Crossref nữa", async () => {
  const hit = {
    doi: "https://doi.org/10.1038/nature14539", display_name: "Deep learning", publication_year: 2015, type: "article",
    authorships: [{ author: { display_name: "Yann LeCun" } }],
  };
  const calls = databases({ openAlex: [hit] });
  assert.equal((await look("LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444.")).status, "found");
  assert.ok(!calls.includes("api.crossref.org/works"));
});

const FAKE_DOI = "Smith, J. (2020). A paper with a bad code. Journal of X, 1(2). https://doi.org/10.1234/nope.99999";

test("Lỗi 2026-12-30: DOI không có thật vẫn là Not found khi Crossref không trả lời", async () => {
  databases({ crossref: 500 });
  const r = await look(FAKE_DOI);
  assert.equal(r.status, "not_found");
  assert.match(r.notes[0], /^This DOI was not found in OpenAlex\. /);
  assert.match(r.notes[1], /^Crossref did not answer in time/);
  databases({});
  const both = await look(FAKE_DOI);
  assert.match(both.notes[0], /not found in Crossref or OpenAlex\. /);
  assert.ok(!both.notes.some((n) => /did not answer/.test(n)));
});

test("OpenAlex không trả lời: chưa kết luận, vì DOI của arXiv hay Zenodo không có trong Crossref", async () => {
  globalThis.fetch = (async (input: unknown) => new Response(null, { status: String(input).includes("openalex") ? 500 : 404 })) as typeof fetch;
  assert.equal((await look(FAKE_DOI)).status, "error");
});

test("Crossref báo gọi quá nhanh hai lần rồi mới trả lời: vẫn tra được", async () => {
  let asked = 0;
  globalThis.fetch = (async (input: unknown) =>
    // Chỉ đếm lượt tra DOI, không đếm lượt tìm theo tên bài sau đó
    String(input).includes("api.crossref.org/works/") ? new Response(null, { status: ++asked < 3 ? 429 : 404 }) : new Response(null, { status: 404 })) as typeof fetch;
  const r = await look(FAKE_DOI);
  assert.equal(asked, 3);
  assert.match(r.notes[0], /not found in Crossref or OpenAlex/);
});
