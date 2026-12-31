// Bộ test cố định cho trích dẫn APA 7th. Mẫu đúng theo ví dụ trên apastyle.apa.org. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cite as citeAs } from "./cite-all";
import { apaAuthors } from "./cite-apa";
import { citationList, type Listable } from "./cite-list";
import { citationsHtml, citationText, type Citation } from "./cite-parts";
import { sentenceCase } from "./sentence-case";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";

const none = { status: "missing" } as const;
const date = (y: number) => ({ "date-parts": [[y]] });

function cite(doi: string, w: Partial<CrossrefWork>): Citation {
  const c = citeAs("apa", doi, { status: "ok", data: { DOI: doi, ...w } }, none);
  assert.ok(c);
  return c;
}
const article = (w: Partial<CrossrefWork>): Partial<CrossrefWork> => ({
  type: "journal-article",
  title: ["A study of sleep"],
  author: [{ given: "John A.", family: "Smith" }],
  "container-title": ["Journal of Sleep"],
  volume: "12",
  issue: "3",
  page: "45-67",
  issued: date(2020),
  ...w,
});
const apaList = (list: { status: Listable["status"]; apa?: Citation; book?: boolean }[]) =>
  citationList(list.map(({ apa, ...r }) => ({ ...r, citations: apa && { apa } })), "apa");
const italics = (c: Citation) => c.parts.filter((p) => p.italic).map((p) => p.text);

test("APA, một tác giả: tạp chí và số tập in nghiêng, trang nối bằng gạch ngang dài, link DOI không có dấu chấm cuối", () => {
  const c = cite("10.1/one", article({}));
  assert.equal(citationText(c), "Smith, J. A. (2020). A study of sleep. Journal of Sleep, 12(3), 45–67. https://doi.org/10.1/one");
  assert.deepEqual(italics(c), ["Journal of Sleep", "12"]);
  assert.deepEqual(c.notes, []);
});

test("APA, hai và ba tác giả: dấu phẩy và & trước người cuối", () => {
  const two = cite("10.1/two", article({ author: [{ given: "John A.", family: "Smith" }, { given: "Kim", family: "Lee" }] }));
  assert.match(citationText(two), /^Smith, J\. A\., & Lee, K\. \(2020\)\. /);
  const three = cite("10.1038/nature14539", {
    ...article({ title: ["Deep learning"], "container-title": ["Nature"], volume: "521", issue: "7553", page: "436-444", issued: date(2015) }),
    author: [{ given: "Yann", family: "LeCun" }, { given: "Yoshua", family: "Bengio" }, { given: "Geoffrey", family: "Hinton" }],
  });
  assert.equal(
    citationText(three),
    "LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539",
  );
});

test("APA, 20 tác giả ghi đủ; từ 21 tác giả ghi 19 người đầu, dấu ba chấm, người cuối", () => {
  const people = (n: number) => Array.from({ length: n }, (_, i) => ({ family: `Name${i + 1}`, initials: "A" }));
  const twenty = apaAuthors(people(20));
  assert.match(twenty, /Name19, A\., & Name20, A\.$/);
  for (const n of [21, 40]) {
    const many = apaAuthors(people(n));
    assert.ok(many.endsWith(`Name19, A., . . . Name${n}, A.`), many);
    assert.ok(!many.includes("&") && !many.includes("Name20, "));
  }
});

test("APA, tên người: gạch nối, Jr., họ có từ nối, tổ chức", () => {
  assert.equal(apaAuthors([{ family: "Sartre", initials: "J-P" }]), "Sartre, J.-P.");
  assert.equal(apaAuthors([{ family: "van der Berg", initials: "AN" }]), "van der Berg, A. N.");
  assert.equal(apaAuthors([{ family: "WHO", initials: "" }, { family: "UNICEF", initials: "" }]), "WHO & UNICEF");
  assert.match(citationText(cite("10.1/jr", article({ author: [{ given: "Martin L.", family: "King", suffix: "Jr." }] }))), /^King, M\. L\., Jr\. \(2020\)/);
  assert.match(citationText(cite("10.1/org", article({ author: [{ name: "World Health Organization" }] }))), /^World Health Organization\. \(2020\)\. /);
});

test("APA, thiếu dữ liệu thì bỏ phần đó, không tự điền", () => {
  const noPages = cite("10.1/np", article({ page: undefined }));
  assert.match(citationText(noPages), /Journal of Sleep, 12\(3\)\. https:/);
  assert.ok(noPages.notes.some((n) => n.includes("page numbers")));
  assert.match(citationText(cite("10.1/ni", article({ issue: undefined }))), /Journal of Sleep, 12, 45–67\. https:/);
  assert.match(citationText(cite("10.1/nv", article({ volume: undefined }))), /Journal of Sleep, \(3\), 45–67\. https:/);
  assert.match(citationText(cite("10.1/ny", article({ issued: undefined }))), /^Smith, J\. A\. \(n\.d\.\)\. /);
  assert.match(citationText(cite("10.1/na", article({ author: [] }))), /^A study of sleep\. \(2020\)\. Journal of Sleep, /);
  assert.equal(citationText(cite("10.1/bare", { type: "journal-article", title: ["Nothing else"] })), "Nothing else. (n.d.). https://doi.org/10.1/bare");
});

test("APA, số bài thay số trang; tên bài kết thúc bằng ? không thêm dấu chấm", () => {
  assert.match(citationText(cite("10.1/e", article({ volume: "13", page: "e0193972" }))), /13\(3\), Article e0193972\. https:/);
  assert.match(citationText(cite("10.1/q", article({ title: ["Does sleep matter?"] }))), /\(2020\)\. Does sleep matter\? Journal of Sleep, /);
});

test("Sentence case: hạ chữ hoa, giữ tên riêng và chữ viết tắt, viết hoa sau dấu hai chấm", () => {
  const to = (s: string) => sentenceCase(s).text;
  assert.equal(to("Attention Is All You Need"), "Attention is all you need");
  assert.equal(to("Climate Change in Australia: A Review of DNA Evidence"), "Climate change in Australia: A review of DNA evidence");
  assert.equal(to("Using ChatGPT and COVID-19 Data With Vietnamese Students"), "Using ChatGPT and COVID-19 data with Vietnamese students");
  assert.equal(to("Children's Sleep and Alzheimer's Disease in New South Wales"), "Children's sleep and Alzheimer's disease in New South Wales");
  assert.equal(to("Meta-Analysis of Problem-Based Learning"), "Meta-analysis of problem-based learning");
  assert.equal(to("DEEP LEARNING FOR SCHOOLS IN CHINA"), "Deep learning for schools in China");
  // Tên bài đã viết thường: chữ hoa còn lại là tên riêng, không đụng tới
  assert.deepEqual(sentenceCase("A history of the Kimberley: life in Broome"), { text: "A history of the Kimberley: Life in Broome", changed: false });
  assert.deepEqual(sentenceCase("Deep learning"), { text: "Deep learning", changed: false });
  assert.equal(to("mRNA vaccines: α-synuclein and p53"), "mRNA vaccines: α-synuclein and p53");
  assert.equal(sentenceCase("Attention Is All You Need").changed, true);
});

test("APA, sách, chương sách, bài hội nghị, luận văn, arXiv", () => {
  const book = cite("10.1/b", {
    type: "book", title: ["The Australian legend"], author: [{ given: "R", family: "Ward" }], "edition-number": "2",
    publisher: "Oxford University Press", "publisher-location": "Melbourne", issued: date(1966),
  });
  assert.equal(citationText(book), "Ward, R. (1966). The Australian legend (2nd ed.). Oxford University Press. https://doi.org/10.1/b");
  assert.deepEqual(italics(book), ["The Australian legend"]);

  const edited = cite("10.1/ed", {
    type: "edited-book", title: ["Creating Australia"], publisher: "Allen & Unwin", issued: date(1997),
    editor: [{ given: "Wayne", family: "Hudson" }, { given: "Geoffrey", family: "Bolton" }],
  });
  assert.equal(citationText(edited), "Hudson, W., & Bolton, G. (Eds.). (1997). Creating Australia. Allen & Unwin. https://doi.org/10.1/ed");

  const chapter = cite("10.1/ch", {
    type: "book-chapter", title: ["History and identity"], author: [{ given: "A", family: "Curthoys" }],
    editor: [{ given: "W", family: "Hudson" }, { given: "G", family: "Bolton" }],
    "container-title": ["Creating Australia: Changing Australian history"], publisher: "Allen & Unwin", page: "23-38", issued: date(1997),
  });
  assert.equal(
    citationText(chapter),
    "Curthoys, A. (1997). History and identity. In W. Hudson & G. Bolton (Eds.), Creating Australia: Changing Australian history (pp. 23–38). Allen & Unwin. https://doi.org/10.1/ch",
  );

  const paper = cite("10.1145/3442188.3445922", {
    type: "proceedings-article", title: ["On the Dangers of Stochastic Parrots"], subtitle: ["Can Language Models Be Too Big? 🦜"],
    author: [{ given: "Emily M.", family: "Bender" }], "container-title": ["Proceedings of the 2021 ACM Conference"],
    publisher: "ACM", page: "610-623", issued: date(2021),
  });
  assert.equal(
    citationText(paper),
    "Bender, E. M. (2021). On the dangers of stochastic parrots: Can language models be too big? In Proceedings of the 2021 ACM Conference (pp. 610–623). ACM. https://doi.org/10.1145/3442188.3445922",
  );

  const thesis = cite("10.1/th", {
    type: "dissertation", title: ["The seeing machine"], author: [{ given: "B. A.", family: "Ballard" }], degree: ["PhD"],
    institution: [{ name: "University of Melbourne" }], issued: date(2003),
  });
  assert.equal(citationText(thesis), "Ballard, B. A. (2003). The seeing machine [Doctoral dissertation, University of Melbourne]. https://doi.org/10.1/th");

  const oa: Fetched<OpenAlexWork> = {
    status: "ok",
    data: { display_name: "Attention Is All You Need", publication_year: 2025, authorships: [{ author: { display_name: "Ashish Vaswani" } }, { author: { display_name: "Aidan N. Gomez" } }] },
  };
  const arxiv = citeAs("apa", "10.48550/arxiv.1706.03762", none, oa);
  assert.ok(arxiv);
  assert.equal(citationText(arxiv), "Vaswani, A., & Gomez, A. N. (2017). Attention is all you need. arXiv. https://doi.org/10.48550/arXiv.1706.03762");
  assert.deepEqual(italics(arxiv), ["Attention is all you need."]);
  assert.equal(citeAs("apa", "10.1/d", { status: "ok", data: { DOI: "10.1/d", type: "dataset", title: ["Data"] } }, none), null);
});

test("Danh mục APA: có Found và Check this, bỏ nguồn bịa và bài bị rút, đếm đúng số nguồn bị bỏ", () => {
  const a = cite("10.1/a", article({ author: [{ given: "Z", family: "Adams" }] }));
  const b = cite("10.1/b", article({}));
  const list = apaList([
    { status: "found", apa: b },
    { status: "check", apa: a },
    { status: "check", apa: { ...b, doi: "10.1/B" } }, // trùng với nguồn đầu
    { status: "check" }, // DOI của một bài khác: không có trích dẫn
    { status: "found", book: true }, // sách trong Open Library: phải tự thêm
    { status: "not_found" },
    { status: "retracted", apa: cite("10.1/r", article({})) }, // kể cả khi lỡ có trích dẫn
    { status: "unsupported" },
    { status: "error" },
  ]);
  assert.deepEqual(list.items.map((i) => [i.citation.doi.toLowerCase(), i.check]), [["10.1/a", true], ["10.1/b", false]]);
  assert.equal(list.duplicates, 1);
  assert.deepEqual(list.leftOut, { notFound: 1, retracted: 1, unsupported: 1, error: 1, books: 1, pages: 0, unsafe: 1, toCheck: 0 });
});

test("Danh mục APA: xếp theo họ tác giả đầu, rồi một tác giả trước nhiều tác giả, rồi năm", () => {
  const by = (doi: string, year: number, ...families: string[]) =>
    ({ status: "found" as const, apa: cite(doi, article({ author: families.map((family) => ({ given: "J", family })), issued: date(year) })) });
  const { items } = apaList([
    by("10.1/6", 2001, "van Dam"),
    by("10.1/5", 2001, "Smithson"),
    by("10.1/4", 2010, "Smith", "Lee"),
    by("10.1/3", 2021, "Smith"),
    by("10.1/2", 2019, "Smith"),
    by("10.1/1", 2020, "O'Brien"),
  ]);
  assert.deepEqual(items.map((i) => i.citation.doi), ["10.1/1", "10.1/2", "10.1/3", "10.1/4", "10.1/5", "10.1/6"]);
});

test("Chép APA giữ chữ nghiêng và không cho chèn HTML", () => {
  const html = citationsHtml([cite("10.1/x", article({ title: ["Sleep &lt;script&gt; study"], "container-title": ["J & K"] }))]);
  assert.ok(html.includes("<i>J &amp; K</i>, <i>12</i>(3), 45–67."));
  assert.ok(!html.includes("<script>"));
});
