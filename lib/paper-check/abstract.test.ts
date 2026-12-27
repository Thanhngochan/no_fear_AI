// Tóm tắt dưới kết quả "Found": đọc đúng chữ và số, và chỉ hiện khi nguồn cho phép. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { paperAbstract, readInvertedIndex, readJats } from "./abstract";
import type { CrossrefWork, OpenAlexWork } from "./sources";

const none = { status: "missing" } as const;
const LONG = "This study followed 120 students for one year and measured how often they opened each source.";
const crossref = (abstract?: string) => ({ status: "ok", data: { DOI: "10.1/x", abstract } as CrossrefWork }) as const;
const openAlex = (doi: string, w: Partial<OpenAlexWork> = {}) => {
  const index: Record<string, number[]> = {};
  LONG.split(" ").forEach((word, i) => (index[word] ??= []).push(i));
  return { status: "ok", data: { doi: `https://doi.org/${doi}`, abstract_inverted_index: index, ...w } as OpenAlexWork } as const;
};

test("Crossref: bỏ thẻ JATS và chữ Abstract, giữ tên từng phần", () => {
  assert.deepEqual(readJats(`<jats:title>Abstract</jats:title><jats:p>${LONG}</jats:p>`), [LONG]);
  assert.deepEqual(
    readJats(`<jats:sec><jats:title>Background:</jats:title>\n <jats:p>${LONG}</jats:p></jats:sec><jats:sec><jats:title>Results</jats:title><jats:p>It <jats:italic>worked</jats:italic>.</jats:p></jats:sec>`),
    [`Background: ${LONG}`, "Results: It worked."],
  );
  assert.deepEqual(readJats(`<p>Abstract. ${LONG}</p>`), [LONG]);
  assert.deepEqual(readJats(LONG), [LONG]);
  const art = "Abstract Expressionism was a movement in American painting that began in New York in the 1940s.";
  assert.deepEqual(readJats(`<jats:p>${art}</jats:p>`), [art]);
});

test("Số liệu không bị đổi nghĩa: dấu bé hơn, số mũ, công thức", () => {
  const [text] = readJats(`<jats:p>${LONG} The effect was large (<jats:italic>p</jats:italic> &lt; 0.05, n &amp;gt; 30) at 10<jats:sup>−3</jats:sup> mol of CO<jats:sub>2</jats:sub>.</jats:p>`)!;
  assert.match(text, /\(p < 0\.05, n > 30\) at 10⁻³ mol of CO2\.$/);
  const [math] = readJats(
    `<jats:p>${LONG} We use <jats:inline-formula><jats:alternatives><jats:tex-math>$$x^2$$</jats:tex-math><mml:math><mml:msup><mml:mi>x</mml:mi><mml:mn>2</mml:mn></mml:msup></mml:math></jats:alternatives></jats:inline-formula> and <mml:math> <mml:mi>k</mml:mi> <mml:mo>=</mml:mo> <mml:mn>5</mml:mn> </mml:math>.</jats:p>`,
  )!;
  assert.match(math, /We use \[formula\] and k=5\.$/);
  // Có thật ở bài phát hiện sóng hấp dẫn (10.1103/PhysRevLett.116.061102): mỗi công thức một tiền tố, tên mục để trống
  const [strain] = readJats(
    `<jats:p>${LONG} A strain of\n <a:math xmlns:a="x">\n <a:mn>1.0</a:mn> <a:msup> <a:mn>10</a:mn> <a:mrow><a:mo>−</a:mo><a:mn>21</a:mn></a:mrow> </a:msup> </a:math>\n and <c:math xmlns:c="x"> <c:mn>5.1</c:mn> <c:mi>σ</c:mi> </c:math>\n .</jats:p><jats:sec><jats:title/></jats:sec>`,
  )!;
  assert.match(strain, /A strain of \[formula\] and 5\.1σ\.$/);
});

test("Bỏ khoảng trắng thừa quanh chữ nghiêng (có thật ở bài của PNAS và Science)", () => {
  const [text] = readJats(`<jats:p>${LONG} A massive ( <jats:italic>N</jats:italic> = 689,003) test, p = .05 .</jats:p><jats:p> <jats:italic>Science</jats:italic> , this issue p. 1146</jats:p>`)!;
  assert.match(text, /A massive \(N = 689,003\) test, p = \.05\.$/);
  assert.equal(readJats(`<jats:p>${LONG}</jats:p><jats:p> <jats:italic>Science</jats:italic> , this issue p. 1146</jats:p>`)![1], "Science, this issue p. 1146");
});

test("Không hiện chỗ trống, chữ giữ chỗ; cắt phần quá dài ở cuối từ", () => {
  assert.equal(readJats("<jats:p>No abstract is available for this article. Please see the full text of the article online.</jats:p>"), null);
  assert.equal(readJats("<jats:title>Abstract</jats:title><jats:p/>"), null);
  const long = readJats(`<jats:p>${`${LONG} `.repeat(100)}</jats:p>`)!;
  assert.ok(long.join("").length <= 4001);
  assert.match(long.at(-1)!, /\w…$/);
});

test("OpenAlex: ghép lại đúng thứ tự từ", () => {
  assert.deepEqual(readInvertedIndex((openAlex("10.1/x").data as OpenAlexWork).abstract_inverted_index!), [LONG]);
});

test("Tóm tắt từ OpenAlex chỉ hiện khi là arXiv hoặc bài có giấy phép mở", () => {
  const text = (doi: string, w?: Partial<OpenAlexWork>) => paperAbstract(doi, none, openAlex(doi, w))?.credit;
  assert.equal(text("10.1/x"), undefined);
  assert.equal(text("10.1/x", { primary_location: { license: "publisher-specific-oa" } }), undefined);
  assert.equal(text("10.1/x", { primary_location: { license: "cc-by-nc-nd" } }), undefined);
  assert.equal(text("10.1/x", { primary_location: { license: "cc-by" } }), "Abstract via OpenAlex. The paper's licence is CC BY.");
  assert.equal(text("10.48550/arxiv.1706.03762"), "Abstract from arXiv, via OpenAlex.");
  // DOI arXiv nhưng OpenAlex trả về bản đăng tạp chí: không biết tóm tắt của bản nào
  assert.equal(paperAbstract("10.48550/arxiv.1706.03762", none, openAlex("10.1/journal")), null);
});

test("Ưu tiên tóm tắt nhà xuất bản gửi lên Crossref, ghi rõ nguồn theo ngôn ngữ", () => {
  const both = paperAbstract("10.1/x", crossref(`<jats:p>${LONG}</jats:p>`), openAlex("10.1/x", { primary_location: { license: "cc-by" } }), "vi");
  assert.deepEqual(both, { text: [LONG], credit: "Tóm tắt do nhà xuất bản gửi lên Crossref." });
  assert.equal(paperAbstract("10.1/x", crossref(), openAlex("10.1/x")), null);
});
