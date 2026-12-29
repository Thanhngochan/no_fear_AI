// Bộ test cho trích dẫn MLA 9. Mẫu đúng viết tay theo MLA Style Center và Purdue OWL (link từng quy tắc ở đầu cite-mla.ts).
// Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cite, citeAll } from "./cite-all";
import { citationList } from "./cite-list";
import { mlaAuthors, mlaPages, mlaPublisher } from "./cite-mla";
import { citationsHtml, citationText, type Citation } from "./cite-parts";
import { DEFAULT_STYLE, readStyle, saveStyle, STYLE_IDS, STYLES } from "./cite-styles";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";

const none = { status: "missing" } as const;
const date = (y: number) => ({ "date-parts": [[y]] });

function mla(doi: string, w: Partial<CrossrefWork>, locale: "en" | "vi" = "en"): Citation {
  const c = cite("mla", doi, { status: "ok", data: { DOI: doi, ...w } }, none, locale);
  assert.ok(c);
  return c;
}
// Chữ in nghiêng nằm giữa hai dấu *
const marked = (c: Citation) => c.parts.map((p) => (p.italic ? `*${p.text}*` : p.text)).join("");
const people = (...names: string[]) =>
  names.map((n) => ({ given: n.split(" ").slice(0, -1).join(" "), family: n.split(" ").at(-1)! }));

// ---------- 10 nguồn thật ----------
// Dữ liệu chép từ Crossref/OpenAlex ngày 2026-12-29, chỉ giữ các trường cần dùng.
// `missing` = những phần phải báo là cơ sở dữ liệu còn thiếu.
type Real = { name: string; doi: string; cr?: Partial<CrossrefWork>; oa?: OpenAlexWork; expected: string; inText: string; missing?: string };

const REAL: Real[] = [
  {
    name: "1 tác giả",
    doi: "10.1207/s15326985ep2803_5",
    cr: { type: "journal-article", title: ["Literature as a psychological tool"], author: people("Alex Kozulin"), "container-title": ["Educational Psychologist"], volume: "28", issue: "3", page: "253-264", publisher: "Informa UK Limited", published: date(1993), language: "en" },
    expected: "Kozulin, Alex. “Literature as a Psychological Tool.” *Educational Psychologist*, vol. 28, no. 3, 1993, pp. 253–64, https://doi.org/10.1207/s15326985ep2803_5.",
    inText: "(Kozulin)",
  },
  {
    // Ví dụ có trên Purdue OWL. OWL ghi đủ ngày "3 Feb. 2006" và tên kho Wiley Online Library; ở đây chỉ có năm
    name: "2 tác giả",
    doi: "10.1002/tox.20155",
    cr: { type: "journal-article", title: ["Toxicity of nitrite to three species of freshwater invertebrates"], author: people("Alvaro Alonso", "Julio A. Camargo"), "container-title": ["Environmental Toxicology"], volume: "21", issue: "1", page: "90-94", publisher: "Wiley", published: date(2006), language: "en" },
    expected: "Alonso, Alvaro, and Julio A. Camargo. “Toxicity of Nitrite to Three Species of Freshwater Invertebrates.” *Environmental Toxicology*, vol. 21, no. 1, 2006, pp. 90–94, https://doi.org/10.1002/tox.20155.",
    inText: "(Alonso and Camargo)",
  },
  {
    name: "3 tác giả: et al.",
    doi: "10.1038/nature14539",
    cr: { type: "journal-article", title: ["Deep learning"], author: people("Yann LeCun", "Yoshua Bengio", "Geoffrey Hinton"), "container-title": ["Nature"], volume: "521", issue: "7553", page: "436-444", published: date(2015), language: "en" },
    expected: "LeCun, Yann, et al. “Deep Learning.” *Nature*, vol. 521, no. 7553, 2015, pp. 436–44, https://doi.org/10.1038/nature14539.",
    inText: "(LeCun et al.)",
  },
  {
    name: "23 tác giả, tạp chí dùng số bài, thiếu số báo",
    doi: "10.1016/j.lindif.2023.102274",
    cr: { type: "journal-article", title: ["ChatGPT for good? On opportunities and challenges of large language models for education"], author: people("Enkelejda Kasneci", "Kathrin Sessler", "Stefan Küchemann", "Maria Bannert"), "container-title": ["Learning and Individual Differences"], volume: "103", page: "102274", "article-number": "102274", published: date(2023), language: "en" },
    expected: "Kasneci, Enkelejda, et al. “ChatGPT for Good? On Opportunities and Challenges of Large Language Models for Education.” *Learning and Individual Differences*, vol. 103, 2023, https://doi.org/10.1016/j.lindif.2023.102274.",
    inText: "(Kasneci et al.)",
    missing: "issue number",
  },
  {
    // Ví dụ có trên MLA Style Center: Berman, Russell. ... ADFL Bulletin, vol. 43, no. 2, 2015, pp. 11–14, DOI.
    // Bản ghi trong Crossref thiếu tác giả và số tập, nên phải báo thiếu chứ không tự điền
    name: "Thiếu tác giả, số tập, số báo",
    doi: "10.1632/adfl.43.2.11",
    cr: { type: "journal-article", title: ["The Necessity of Second-Language Learning"], author: [], "container-title": ["ADFL"], page: "11-14", publisher: "Modern Language Association (MLA)", published: date(2015), language: "en" },
    expected: "“The Necessity of Second-Language Learning.” *ADFL*, 2015, pp. 11–14, https://doi.org/10.1632/adfl.43.2.11.",
    inText: "(“The Necessity of Second-Language Learning”)",
    missing: "author, volume number, issue number",
  },
  {
    name: "Tên tác giả chỉ có chữ viết tắt",
    doi: "10.2307/2118477",
    cr: { type: "journal-article", title: ["A Contribution to the Empirics of Economic Growth"], author: people("N. G. Mankiw", "D. Romer", "D. N. Weil"), "container-title": ["The Quarterly Journal of Economics"], volume: "107", issue: "2", page: "407-437", published: date(1992), language: "en" },
    expected: "Mankiw, N. G., et al. “A Contribution to the Empirics of Economic Growth.” *The Quarterly Journal of Economics*, vol. 107, no. 2, 1992, pp. 407–37, https://doi.org/10.2307/2118477.",
    inText: "(Mankiw et al.)",
  },
  {
    name: "Chương sách, thiếu người biên tập",
    doi: "10.1017/cbo9780511809477.003",
    cr: { type: "book-chapter", title: ["Belief in the law of small numbers"], author: people("Amos Tversky", "Daniel Kahneman"), "container-title": ["Judgment under Uncertainty"], page: "23-31", "edition-number": "1", publisher: "Cambridge University Press", published: date(1982) },
    expected: "Tversky, Amos, and Daniel Kahneman. “Belief in the Law of Small Numbers.” *Judgment under Uncertainty*, Cambridge UP, 1982, pp. 23–31, https://doi.org/10.1017/cbo9780511809477.003.",
    inText: "(Tversky and Kahneman)",
    missing: "book editors",
  },
  {
    name: "Bài hội nghị, tên bài kết thúc bằng dấu hỏi",
    doi: "10.1145/3442188.3445922",
    cr: { type: "proceedings-article", title: ["On the Dangers of Stochastic Parrots"], subtitle: ["Can Language Models Be Too Big? 🦜"], author: people("Emily M. Bender", "Timnit Gebru", "Angelina McMillan-Major", "Shmargaret Shmitchell"), "container-title": ["Proceedings of the 2021 ACM Conference on Fairness, Accountability, and Transparency"], page: "610-623", publisher: "ACM", published: date(2021) },
    expected: "Bender, Emily M., et al. “On the Dangers of Stochastic Parrots: Can Language Models Be Too Big?” *Proceedings of the 2021 ACM Conference on Fairness, Accountability, and Transparency*, ACM, 2021, pp. 610–23, https://doi.org/10.1145/3442188.3445922.",
    inText: "(Bender et al.)",
  },
  {
    name: "Sách, nhà xuất bản đại học",
    doi: "10.7208/chicago/9780226458106.001.0001",
    cr: { type: "monograph", title: ["The Structure of Scientific Revolutions"], author: people("Thomas S. Kuhn"), publisher: "University of Chicago Press", published: date(1996), language: "en" },
    expected: "Kuhn, Thomas S. *The Structure of Scientific Revolutions*. U of Chicago P, 1996, https://doi.org/10.7208/chicago/9780226458106.001.0001.",
    inText: "(Kuhn)",
  },
  {
    name: "Preprint arXiv (chỉ có trong OpenAlex)",
    doi: "10.48550/arxiv.1706.03762",
    oa: { doi: "https://doi.org/10.48550/arxiv.1706.03762", display_name: "Attention Is All You Need", publication_year: 2017, language: "en", authorships: ["Ashish Vaswani", "Noam Shazeer", "Niki Jitendra Parmar"].map((n) => ({ author: { display_name: n } })) },
    expected: "Vaswani, Ashish, et al. “Attention Is All You Need.” *arXiv*, 2017, https://doi.org/10.48550/arXiv.1706.03762.",
    inText: "(Vaswani et al.)",
  },
];

for (const [i, r] of REAL.entries()) {
  test(`MLA, nguồn thật ${i + 1}/10: ${r.name}`, () => {
    const cr: Fetched<CrossrefWork> = r.cr ? { status: "ok", data: { DOI: r.doi, ...r.cr } } : none;
    const c = cite("mla", r.doi, cr, r.oa ? { status: "ok", data: r.oa } : none);
    assert.ok(c);
    assert.equal(marked(c), r.expected);
    assert.equal(c.inText, r.inText);
    const said = c.notes.find((n) => n.startsWith("Missing from the database: "));
    assert.equal(said?.match(/^Missing from the database: (.*?)\. This is/)?.[1], r.missing);
  });
}

// ---------- Từng quy tắc ----------

const article = (w: Partial<CrossrefWork>): Partial<CrossrefWork> => ({
  type: "journal-article", title: ["A study of sleep"], author: people("John Smith"), "container-title": ["Journal of Sleep"],
  volume: "12", issue: "3", page: "45-67", issued: date(2020), ...w,
});

test("MLA, thiếu dữ liệu: bỏ phần đó, báo rõ thiếu gì bằng cả hai thứ tiếng, không ghi n.d.", () => {
  const noPages = mla("10.1/np", article({ page: undefined }));
  assert.equal(marked(noPages), "Smith, John. “A Study of Sleep.” *Journal of Sleep*, vol. 12, no. 3, 2020, https://doi.org/10.1/np.");
  assert.deepEqual(noPages.notes, ["Missing from the database: page numbers. This is left out, not guessed. Add it if the source has it."]);
  assert.match(mla("10.1/np", article({ page: undefined }), "vi").notes[0], /^Cơ sở dữ liệu còn thiếu: số trang\. /);

  const bare = mla("10.1/bare", { type: "journal-article", title: ["Nothing else"] });
  assert.equal(citationText(bare), "“Nothing Else.” https://doi.org/10.1/bare.");
  assert.match(bare.notes[0], /: author, journal name, volume number, issue number, year, page numbers\. /);
  assert.deepEqual(mla("10.1/full", article({})).notes, []);
});

test("MLA, thiếu DOI: trích dẫn dừng ở số trang và báo thiếu DOI", () => {
  const c = mla("", article({}));
  assert.equal(marked(c), "Smith, John. “A Study of Sleep.” *Journal of Sleep*, vol. 12, no. 3, 2020, pp. 45–67.");
  assert.match(c.notes[0], /^Missing from the database: DOI \(or the web address/);
});

test("MLA, tên người: chỉ đảo tên đầu, Jr., tổ chức, chữ viết tắt có dấu chấm", () => {
  const p = (given: string, family: string, suffix?: string) => ({ given, family, initials: "", suffix });
  assert.equal(mlaAuthors([p("Martin L", "King", "Jr."), p("JA", "Smith")]), "King, Martin L., Jr., and J. A. Smith");
  assert.equal(mlaAuthors([p("Ann", "Lee"), p("John D.", "Rockefeller", "IV")]), "Lee, Ann, and John D. Rockefeller IV");
  assert.equal(mlaAuthors([p("Jean-Pierre", "Sartre")]), "Sartre, Jean-Pierre");
  assert.equal(mlaAuthors([{ family: "World Health Organization", initials: "" }]), "World Health Organization");
});

test("MLA, tên Việt: bài tiếng Việt để họ đứng trước nên không đảo; bài tiếng Anh thì đảo như thường", () => {
  const author = [{ given: "Trần Hoàng", family: "Long" }, { given: "Nguyễn Thị Quế", family: "Như" }, { given: "Huỳnh Quốc", family: "Tuấn" }];
  const vi = mla("10.1/vi", article({ title: ["NGHIÊN CỨU MUA HÀNG TRỰC TUYẾN Ở VIỆT NAM"], author }));
  assert.match(citationText(vi), /^Trần Hoàng Long et al\. “Nghiên cứu mua hàng trực tuyến ở Việt Nam\.” /);
  assert.equal(vi.inText, "(Trần et al.)");
  assert.match(citationText(mla("10.1/en", article({ author }))), /^Trần, Hoàng Long, et al\. “A Study of Sleep\.” /);
});

test("MLA, số trang: rút gọn từ 100 trở lên, một trang, trang không liền nhau", () => {
  // Các cặp số lấy từ hướng dẫn MLA 9 của Pitt Community College
  for (const [from, to] of [["11-18", "11–18"], ["94-125", "94–125"], ["499-507", "499–507"], ["105-107", "105–07"], ["675-687", "675–87"], ["1006-1008", "1006–08"], ["1502-1607", "1502–607"], ["S12-S20", "S12–S20"]]) {
    assert.equal(mlaPages(from), `pp. ${to}`);
  }
  assert.equal(mlaPages("45"), "p. 45");
  assert.equal(mlaPages("45-45"), "p. 45");
  assert.equal(mlaPages("12-15,20"), "pp. 12+");
});

test("MLA, nhà xuất bản: UP, bỏ chữ kinh doanh, & thành and", () => {
  assert.equal(mlaPublisher("Oxford University Press"), "Oxford UP");
  assert.equal(mlaPublisher("Cambridge University Press (CUP)"), "Cambridge UP");
  assert.equal(mlaPublisher("Allen & Unwin"), "Allen and Unwin");
  assert.equal(mlaPublisher("SAGE Publications, Inc."), "SAGE Publications");
  assert.equal(mlaPublisher("MIT Press"), "MIT Press");
});

test("MLA, sách: người biên tập, lần xuất bản, chương sách, tổ chức tự xuất bản", () => {
  const editor = people("Wayne Hudson", "Geoffrey Bolton");
  const book = { publisher: "Allen & Unwin", issued: date(1997) };
  assert.equal(
    marked(mla("10.1/ed", { type: "edited-book", title: ["Creating Australia"], editor, ...book })),
    "Hudson, Wayne, and Geoffrey Bolton, editors. *Creating Australia*. Allen and Unwin, 1997, https://doi.org/10.1/ed.",
  );
  assert.equal(
    marked(mla("10.1/ch", { type: "book-chapter", title: ["History and identity"], author: people("Ann Curthoys"), editor, "container-title": ["Creating Australia"], "edition-number": "2", page: "23-38", ...book })),
    "Curthoys, Ann. “History and Identity.” *Creating Australia*, edited by Wayne Hudson and Geoffrey Bolton, 2nd ed., Allen and Unwin, 1997, pp. 23–38, https://doi.org/10.1/ch.",
  );
  const many = mla("10.1/m", { type: "book-chapter", title: ["One"], author: people("Ann Lee"), editor: people("Kevin Killeen", "Helen Smith", "Rachel Willie"), "container-title": ["Two"] });
  assert.ok(citationText(many).includes("Two, edited by Kevin Killeen et al., https:"));
  const report = mla("10.1/r", { type: "report", title: ["Education at a glance"], author: [{ name: "OECD" }], publisher: "OECD", issued: date(2023) });
  assert.equal(marked(report), "*Education at a Glance*. OECD, 2023, https://doi.org/10.1/r.");
  assert.deepEqual(report.notes, []);
});

test("MLA, luận văn: trường và loại đứng sau năm; không rõ loại thì không đoán là PhD", () => {
  const thesis = (degree?: string[]) =>
    mla("10.1/th", { type: "dissertation", title: ["The seeing machine"], author: people("Bernadette Ballard"), degree, institution: [{ name: "Northwestern University" }], issued: date(2010) });
  assert.equal(marked(thesis(["PhD"])), "Ballard, Bernadette. *The Seeing Machine*. 2010. Northwestern U, PhD dissertation. https://doi.org/10.1/th.");
  assert.match(citationText(thesis(["Doctor of Education"])), /Northwestern U, doctoral dissertation\./);
  assert.match(citationText(thesis(["Master of Arts"])), /Northwestern U, master's thesis\./);
  assert.match(citationText(thesis()), /Northwestern U, thesis\./);
  assert.match(thesis().notes[0], /type of thesis/);
});

test("MLA, ngoặc kép trong tên bài đổi thành ngoặc đơn, dấu chấm nằm trong ngoặc", () => {
  assert.match(citationText(mla("10.1/q", article({ title: ['The meaning of "sleep"'] }))), /“The Meaning of ‘Sleep\.’” /);
  assert.match(citationText(mla("10.1/q", article({ title: ["The “sleep” question"] }))), /“The ‘Sleep’ Question\.” /);
});

// ---------- Danh mục ----------

test("Works Cited: xếp theo tác giả rồi tên bài (không theo năm), bỏ nguồn không tìm thấy và bài bị rút", () => {
  const by = (doi: string, title: string, year: number, ...names: string[]) => ({
    status: "found" as const,
    citations: { mla: mla(doi, article({ title: [title], author: people(...names), issued: date(year) })) },
  });
  const list = citationList(
    [
      by("10.1/6", "Zebra", 2001, "Ann Smithson"),
      by("10.1/5", "Apples", 1990, "John Smith", "Kim Lee", "Bo Park"),
      by("10.1/4", "Sleep", 1990, "John Smith", "Kim Lee"),
      by("10.1/3", "Zebra", 1990, "John Smith"),
      by("10.1/2", "The apple", 2020, "John Smith"),
      { ...by("10.1/1", "Bees", 2020, "Ann Adams"), status: "check" as const },
      { ...by("10.1/7", "Gone", 2020, "Ann Bell"), status: "retracted" as const },
      { status: "not_found" as const },
    ],
    "mla",
  );
  assert.deepEqual(list.items.map((i) => i.citation.doi), ["10.1/1", "10.1/2", "10.1/3", "10.1/4", "10.1/5", "10.1/6"]);
  assert.equal(list.items[0].check, true);
  assert.deepEqual([list.leftOut.retracted, list.leftOut.notFound], [1, 1]);
});

test("Tiêu đề: Works Cited, một nguồn thì Work Cited, nằm ở đầu phần được chép", () => {
  const t = <X,>(en: X) => en;
  assert.deepEqual(STYLES.mla.heading(t, 2), { text: "Works Cited", copy: true });
  assert.equal(STYLES.mla.heading(t, 1).text, "Work Cited");
  const html = citationsHtml([mla("10.1/a", article({}))], "Works Cited");
  assert.ok(html.startsWith('<p style="text-align:center">Works Cited</p><p style="margin-left:36pt;text-indent:-36pt">Smith, John. “A Study of Sleep.” <i>Journal of Sleep</i>'));
});

test("Harvard chỉ lấy Found, và đếm riêng nguồn Check this bị bỏ", () => {
  const citations = citeAll("10.1/a", { status: "ok", data: { DOI: "10.1/a", ...article({}) } }, none, "en")!;
  assert.deepEqual(Object.keys(citations), [...STYLE_IDS]);
  assert.equal(citationList([{ status: "check", citations }], "harvard").leftOut.toCheck, 1);
  assert.equal(citationList([{ status: "check", citations }], "mla").items.length, 1);
});

test("Nhớ kiểu chọn lần trước; dữ liệu lạ hoặc trình duyệt chặn lưu thì về kiểu mặc định", () => {
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  assert.equal(readStyle(() => store), DEFAULT_STYLE);
  saveStyle(() => store, "mla");
  assert.equal(readStyle(() => store), "mla");
  data.set("nf-cite-style", "toString");
  assert.equal(readStyle(() => store), DEFAULT_STYLE);
  const blocked = () => {
    throw new Error("SecurityError");
  };
  assert.equal(readStyle(blocked), DEFAULT_STYLE);
  assert.doesNotThrow(() => saveStyle(blocked, "mla"));
});
