// Bộ test cố định cho trích dẫn Harvard. Mẫu đúng lấy từ hướng dẫn Harvard của UNSW. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { cite } from "./cite-all";
import { citationList, sameInText } from "./cite-list";
import { citationsHtml, citationText } from "./cite-parts";
import { arxivYear, initialsOf, looksTitleCase, splitFullName } from "./cite-source";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";

const none = { status: "missing" } as const;
const date = (y: number) => ({ "date-parts": [[y]] });

function fromCrossref(doi: string, w: Partial<CrossrefWork>) {
  const c = cite("harvard", doi, { status: "ok", data: { DOI: doi, ...w } }, none);
  assert.ok(c);
  return c;
}

test("Bài tạp chí: đúng từng chữ như ví dụ Kozulin của UNSW", () => {
  const c = fromCrossref("10.1207/s15326985ep2803_5", {
    type: "journal-article",
    title: ["Literature as a psychological tool"],
    author: [{ given: "Alex", family: "Kozulin" }],
    "container-title": ["Educational Psychologist"],
    volume: "28",
    issue: "3",
    page: "253-265",
    issued: date(1993),
  });
  assert.equal(
    citationText(c),
    "Kozulin, A 1993, 'Literature as a psychological tool', Educational Psychologist, vol. 28, no. 3, pp. 253-265, DOI:10.1207/s15326985ep2803_5.",
  );
  assert.deepEqual(c.parts.filter((p) => p.italic).map((p) => p.text), ["Educational Psychologist"]);
  assert.equal(c.inText, "(Kozulin 1993)");
  assert.deepEqual(c.notes, []);
});

test("Ba tác giả: dấu & trước tác giả cuối, trong bài ghi đủ ba họ", () => {
  const c = fromCrossref("10.1038/nature14539", {
    type: "journal-article",
    title: ["Deep learning"],
    author: [
      { given: "Yann", family: "LeCun" },
      { given: "Yoshua", family: "Bengio" },
      { given: "Geoffrey", family: "Hinton" },
    ],
    "container-title": ["Nature"],
    volume: "521",
    issue: "7553",
    page: "436–444",
    issued: date(2015),
  });
  assert.match(citationText(c), /^LeCun, Y, Bengio, Y & Hinton, G 2015, 'Deep learning', Nature, vol\. 521, no\. 7553, pp\. 436-444,/);
  assert.equal(c.inText, "(LeCun, Bengio & Hinton 2015)");
});

test("Hơn ba tác giả: danh mục ghi đủ, trong bài dùng et al.", () => {
  const c = fromCrossref("10.1/x", {
    type: "journal-article",
    title: ["A study"],
    author: ["Leeder", "Dobson", "Gibbers", "Patel"].map((family) => ({ given: "S. R.", family })),
    "container-title": ["J"],
    issued: date(1996),
  });
  assert.match(citationText(c), /^Leeder, SR, Dobson, SR, Gibbers, SR & Patel, SR 1996,/);
  assert.equal(c.inText, "(Leeder et al. 1996)");
});

test("Chương sách: có người biên tập, nhà xuất bản, nơi xuất bản như ví dụ Curthoys", () => {
  const c = fromCrossref("10.1/ch", {
    type: "book-chapter",
    title: ["History and identity"],
    author: [{ given: "A", family: "Curthoys" }],
    editor: [
      { given: "W", family: "Hudson" },
      { given: "G", family: "Bolton" },
    ],
    "container-title": ["Creating Australia: changing Australian history"],
    publisher: "Allen & Unwin",
    "publisher-location": "Sydney",
    page: "23-38",
    issued: date(1997),
  });
  assert.equal(
    citationText(c),
    "Curthoys, A 1997, 'History and identity', in W Hudson & G Bolton (eds), Creating Australia: changing Australian history, Allen & Unwin, Sydney, pp. 23-38, DOI:10.1/ch.",
  );
});

test("Sách: tên in nghiêng, lần xuất bản; sách do biên tập ghi (eds)", () => {
  const ward = fromCrossref("10.1/ward", {
    type: "book",
    title: ["The Australian legend"],
    author: [{ given: "R", family: "Ward" }],
    "edition-number": "2",
    publisher: "Oxford University Press",
    "publisher-location": "Melbourne",
    issued: date(1966),
  });
  assert.equal(citationText(ward), "Ward, R 1966, The Australian legend, 2nd edn, Oxford University Press, Melbourne, DOI:10.1/ward.");
  assert.ok(ward.parts.some((p) => p.italic && p.text === "The Australian legend"));

  const edited = fromCrossref("10.1/ed", {
    type: "edited-book",
    title: ["Creating Australia"],
    editor: [
      { given: "Wayne", family: "Hudson" },
      { given: "Geoffrey", family: "Bolton" },
    ],
    publisher: "Allen & Unwin",
    issued: date(1997),
  });
  assert.match(citationText(edited), /^Hudson, W & Bolton, G \(eds\) 1997, Creating Australia, Allen & Unwin, DOI/);
  assert.equal(edited.inText, "(Hudson & Bolton 1997)");
  assert.ok(edited.notes.some((n) => n.includes("place of publication")));
});

test("Luận văn: tên trong ngoặc đơn, không in nghiêng", () => {
  const c = fromCrossref("10.1/th", {
    type: "dissertation",
    title: ["The seeing machine"],
    author: [{ given: "B. A.", family: "Ballard" }],
    degree: ["PhD"],
    institution: [{ name: "University of Melbourne" }],
    issued: date(2003),
  });
  assert.equal(citationText(c), "Ballard, BA 2003, 'The seeing machine', PhD thesis, University of Melbourne, DOI:10.1/th.");
  assert.ok(!c.parts.some((p) => p.italic));
});

test("Bài online: số bài thay số trang, thiếu dữ liệu thì nhắc chứ không đoán", () => {
  const c = fromCrossref("10.1371/journal.pone.0209899", {
    type: "journal-article",
    title: ["An online study"],
    author: [{ given: "Ann", family: "Lee" }],
    "container-title": ["PLOS ONE"],
    volume: "14",
    page: "e0209899",
    issued: date(2019),
  });
  assert.match(citationText(c), /PLOS ONE, vol\. 14, article e0209899, DOI/);

  const bare = fromCrossref("10.1/b", { type: "journal-article", title: ["No details at all"] });
  assert.equal(citationText(bare), "'No details at all' n.d., DOI:10.1/b.");
  assert.equal(bare.inText, "(No details at all n.d.)");
  assert.equal(bare.notes.length, 5);
});

test("Năm bản in khác năm đăng online: dùng năm bản in và nói rõ", () => {
  const c = fromCrossref("10.1/y", {
    type: "journal-article",
    title: ["A late print"],
    author: [{ given: "Ann", family: "Lee" }],
    "container-title": ["J"],
    volume: "1",
    page: "1-2",
    published: date(2019),
    "published-print": date(2020),
  });
  assert.equal(c.inText, "(Lee 2020)");
  assert.match(c.notes[0], /online in 2019 and in print in 2020/);
});

test("arXiv: năm lấy từ mã, ghi là preprint, không dùng năm của bản OpenAlex đã gộp", () => {
  const oa: Fetched<OpenAlexWork> = {
    status: "ok",
    data: {
      doi: "https://doi.org/10.65215/other",
      display_name: "Attention Is All You Need",
      publication_year: 2025,
      type: "preprint",
      authorships: ["Ashish Vaswani", "Noam Shazeer", "Aidan N. Gomez", "Łukasz Kaiser"].map((n) => ({ author: { display_name: n } })),
    },
  };
  const c = cite("harvard", "10.48550/arxiv.1706.03762", none, oa);
  assert.ok(c);
  assert.equal(
    citationText(c),
    "Vaswani, A, Shazeer, N, Gomez, AN & Kaiser, Ł 2017, 'Attention Is All You Need', arXiv, preprint, DOI:10.48550/arXiv.1706.03762.",
  );
  assert.equal(c.inText, "(Vaswani et al. 2017)");
  assert.ok(c.notes.some((n) => n.includes("sentence case")));
  // DOI thường mà bản ghi OpenAlex là của bài khác: không viết trích dẫn
  assert.equal(cite("harvard", "10.1/preprint", none, oa), null);
  assert.equal(arxivYear("10.48550/arxiv.hep-th/9901001"), 1999);
  assert.equal(arxivYear("10.48550/arxiv.cond-mat/0102536"), 2001);
});

test("Loại không hỗ trợ (dataset) thì không có trích dẫn", () => {
  assert.equal(cite("harvard", "10.1/d", { status: "ok", data: { DOI: "10.1/d", type: "dataset", title: ["Data"] } }, none), null);
});

test("Tên viết tắt và tách họ", () => {
  assert.equal(initialsOf("Jean-Pierre"), "J-P");
  assert.equal(initialsOf("J.-P."), "J-P");
  assert.equal(initialsOf("Aidan N."), "AN");
  assert.equal(initialsOf("SR"), "SR");
  assert.equal(initialsOf(""), "");
  assert.deepEqual(splitFullName("Jan van der Berg"), { family: "van der Berg", initials: "J", given: "Jan" });
  assert.deepEqual(splitFullName("Youmans, Elizabeth M"), { family: "Youmans", initials: "EM", given: "Elizabeth M" });
  assert.deepEqual(splitFullName("Plato"), { family: "Plato", initials: "" });
});

test("Nhận ra tên bài viết hoa kiểu tiêu đề", () => {
  assert.equal(looksTitleCase("Attention Is All You Need"), true);
  assert.equal(looksTitleCase("Deep learning"), false);
  assert.equal(looksTitleCase("The Rocks: Life in early Sydney"), false);
});

test("Danh mục: xếp ABC, bỏ trùng, giữ chữ nghiêng và không cho chèn HTML", () => {
  const make = (doi: string, family: string, title: string) =>
    fromCrossref(doi, { type: "journal-article", title: [title], author: [{ given: "A", family }], "container-title": ["J & K"], issued: date(2020) });
  const found = [make("10.1/b", "Zhu", "Second"), make("10.1/a", "adams", "First &lt;script&gt;"), make("10.1/B", "Zhu", "Second")];
  const list = citationList(found.map((harvard) => ({ status: "found", citations: { harvard } })), "harvard").items.map((i) => i.citation);
  assert.deepEqual(list.map((c) => c.doi), ["10.1/a", "10.1/B"]);
  const html = citationsHtml(list);
  assert.ok(html.includes("<i>J &amp; K</i>"));
  assert.ok(html.includes("&lt;script&gt;") && !html.includes("<script>"));
  assert.deepEqual(sameInText([make("10.1/1", "Lee", "One"), make("10.1/2", "Lee", "Two")]), ["(Lee 2020)"]);
});

test("Dữ liệu bẩn có thật trong Crossref: emoji trong tên bài, phụ đề ở ô riêng, ô nơi xuất bản lẫn chữ khác", () => {
  const bender = fromCrossref("10.1145/3442188.3445922", {
    type: "proceedings-article",
    title: ["On the Dangers of Stochastic Parrots"],
    subtitle: ["Can Language Models Be Too Big? 🦜"],
    author: [{ given: "Emily M.", family: "Bender" }],
    "container-title": ["Proceedings of the 2021 ACM Conference"],
    publisher: "ACM",
    "publisher-location": "New York, NY, USA",
    page: "610-623",
    issued: date(2021),
  });
  assert.equal(
    citationText(bender),
    "Bender, EM 2021, 'On the Dangers of Stochastic Parrots: Can Language Models Be Too Big?', in Proceedings of the 2021 ACM Conference, ACM, New York, NY, USA, pp. 610-623, DOI:10.1145/3442188.3445922.",
  );
  const dawson = fromCrossref("10.4324/9780429324178", {
    type: "monograph",
    title: ["Defending assessment security in a digital world"],
    author: [{ given: "Phillip", family: "Dawson" }],
    publisher: "Routledge",
    "publisher-location": "Abingdon, Oxon ; New York, NY : Routledge, 2021.",
    issued: date(2020),
  });
  assert.match(citationText(dawson), /world, Routledge, Abingdon, Oxon, DOI:/);
});

test("Lỗi 2026-12-23: số bài của Elsevier nằm trong ô số trang không được ghi thành 'p. 102274'", () => {
  const c = fromCrossref("10.1016/j.lindif.2023.102274", {
    type: "journal-article",
    title: ["ChatGPT for good? On opportunities and challenges of large language models for education"],
    author: [{ given: "Enkelejda", family: "Kasneci" }],
    "container-title": ["Learning and Individual Differences"],
    volume: "103",
    page: "102274",
    issued: date(2023),
  });
  assert.match(citationText(c), /, vol\. 103, article 102274, DOI:/);
});
