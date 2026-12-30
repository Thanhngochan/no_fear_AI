// Nhận ra sách, báo cáo, trang web. Phần quan trọng nhất: bài báo bịa không được nhận nhầm. Chạy: npm test
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { checkReferences } from "./check-list";
import { forSidebar } from "./docs-request";
import { lookupReference } from "./reference-lookup";
import { parseReference } from "./references";
import { selfCheck, sourceType } from "./source-type";
import { EXAMPLE_LIST } from "./share-list";

const typeOf = (raw: string) => sourceType(parseReference(raw));

const REAL: Record<string, string[]> = {
  book: [
    "Kahneman, D. (2011). Thinking, fast and slow. Farrar, Straus and Giroux.",
    "Harari, Y. N. (2014). Sapiens. Harvill Secker.",
    "Creswell, J. W., & Creswell, J. D. (2018). Research design: Qualitative, quantitative, and mixed methods approaches (5th ed.). SAGE Publications.",
    "American Psychological Association. (2020). Publication manual of the American Psychological Association (7th ed.).",
    "Myers, D. G., & DeWall, C. N. (2021). Psychology (13th ed.). Worth.",
    "Piaget, J., & Inhelder, B. (1969). The psychology of the child (H. Weaver, Trans.; 2nd ed.). Basic Books.",
    "Kahneman, D 2011, Thinking, fast and slow, Penguin, London.",
    "Bryman, A 2016, Social research methods, 5th edn, Oxford University Press, Oxford.",
    "Kahneman, D. (2011) Thinking, fast and slow. London: Penguin Books.",
    "Kahneman, Daniel. Thinking, Fast and Slow. Farrar, Straus and Giroux, 2011.",
    "Sadock BJ, Sadock VA, Ruiz P. Kaplan and Sadock's synopsis of psychiatry. 11th ed. Philadelphia: Wolters Kluwer; 2015.",
    "Nguyễn Văn Tuấn. (2018). Phương pháp nghiên cứu khoa học. Nhà xuất bản Tổng hợp.",
    "Freire, P. (2000). Pedagogy of the oppressed (M. B. Ramos, Trans.; 30th anniversary ed.). Continuum. (Original work published 1970)",
    "Russell S, Norvig P. Artificial intelligence: a modern approach. 4th ed. Hoboken: Pearson; 2021.",
    "S. Russell and P. Norvig, Artificial Intelligence: A Modern Approach, 4th ed. Hoboken, NJ, USA: Pearson, 2021.",
    "Saunders, M., Lewis, P. & Thornhill, A. (2019) Research Methods for Business Students. 8th edn. Harlow: Pearson.",
    "Duhigg, C. (2012). The power of habit. ISBN 978-1-4000-6928-6.",
  ],
  chapter: [
    "Vygotsky, L. S. (1978). Interaction between learning and development. In M. Cole & V. John-Steiner (Eds.), Mind in society: The development of higher psychological processes (pp. 79–91). Harvard University Press.",
    "Smith, J 2015, 'Teaching with technology', in P Brown (ed.), Handbook of modern teaching, Routledge, London, pp. 23–45.",
  ],
  report: [
    "Australian Institute of Health and Welfare. (2022). Australia's health 2022: Data insights (Catalogue No. AUS 240).",
    "World Health Organization. (2021). Global strategy on digital health 2020-2025.",
    "Smith, J., & Lee, K. (2019). Teens and their experiences on social media. Pew Research Center.",
    "Department of Health 2020, National preventive health strategy, Department of Health, Canberra.",
    "National Cancer Institute. (2018). Facing forward: Life after cancer treatment (NIH Publication No. 18-2424). U.S. Department of Health and Human Services, National Institutes of Health. https://www.cancer.gov/publications/patient-education/life-after-treatment.pdf",
  ],
  website: [
    "World Health Organization. (2023, March 31). Depression. https://www.who.int/news-room/fact-sheets/detail/depression",
    "Mayo Clinic. (n.d.). Depression (major depressive disorder). https://www.mayoclinic.org/diseases-conditions/depression/symptoms-causes/syc-20356007",
    "BBC News. (2023, May 2). AI 'godfather' Geoffrey Hinton warns of dangers as he quits Google. https://www.bbc.com/news/world-us-canada-65452940",
    "Metz, C. (2023, May 1). The godfather of A.I. leaves Google and warns of danger ahead. The New York Times. https://www.nytimes.com/2023/05/01/technology/ai-google-chatbot-engineer-quits-hinton.html",
    "OpenAI. (2022). Introducing ChatGPT. https://openai.com/blog/chatgpt",
    "Australian Bureau of Statistics 2021, Population: Census, Australian Bureau of Statistics, viewed 3 May 2023, <https://www.abs.gov.au/statistics/people/population/population-census/2021>.",
    "Heaven, W. D. (2023). ChatGPT is going to change education, not destroy it. MIT Technology Review. https://www.technologyreview.com/2023/04/06/1071059/chatgpt-change-not-destroy-education-openai/",
  ],
};

for (const [type, refs] of Object.entries(REAL)) {
  for (const raw of refs) test(`Nhận ra ${type}: ${raw.slice(0, 60)}`, () => assert.equal(typeOf(raw), type));
}

// Trích dẫn tự đặt ra theo kiểu chatbot hay bịa, cộng vài bài báo có thật: tất cả phải giữ nguyên "Not found"
const ARTICLES = [
  EXAMPLE_LIST.split("\n")[3],
  "Nguyen, T., & Smith, R. (2021). Blue light glasses reduce exam anxiety in nursing students: A randomized trial. Journal of Nursing Education, 60(4), 201–209.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Computers & Education, 189, 104601.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Computers & Education.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Computers & Education, Elsevier.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Computers & Education. Elsevier.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Computers & Education. https://www.sciencedirect.com/science/article/pii/S0360131522001",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Computers & Education. https://www.example.com/chatbots",
  "Carter, L. (2022, March 4). Chatbots and the writing habits of undergraduates. Journal of Learning. https://www.example.com/chatbots",
  "Carter, L 2022, 'Chatbots and the writing habits of undergraduates', Computers & Education, vol. 189, no. 2, pp. 1–12, viewed 3 May 2023, <https://www.example.com/a>.",
  "Carter, L 2022, 'Chatbots and the writing habits of undergraduates', Computers & Education, Elsevier.",
  "Carter L, Osei K. Chatbots and the writing habits of undergraduates. Comput Educ. 2022;189:104601.",
  'L. Carter, "Chatbots and the writing habits of undergraduates," IEEE Trans. Learn. Technol., vol. 15, no. 2, pp. 1–12, 2022.',
  'Carter, Lena. "Chatbots and the Writing Habits of Undergraduates." Computers & Education, vol. 189, 2022, pp. 1-12.',
  "Carter, L. (2022, June 3–5). Chatbots and the writing habits of undergraduates [Paper presentation]. Learning Analytics Conference, Sydney. https://example.com/a",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. In Proceedings of the 12th Learning Conference (pp. 1–12). Springer.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. In K. Osei (Ed.), Proceedings of the Learning Conference (pp. 1–12). Springer.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Bulletin of the World Health Organization, 100(3), 201–209.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Harvard Educational Review.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Harvard Educational Review. Retrieved May 3, 2023, from https://www.example.com/a",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates (Working Paper No. 30123). National Bureau of Economic Research.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. Nature Publishing Group.",
  "Carter, L. (2022). Chatbots and the writing habits of undergraduates. International Organization.",
  "Carter, L. (2022). Chatbots in the Oxford University Press archive. Learning and Instruction, 80, 101.",
  "Carter, L. (2022). Overcrowding in the emergency department (ED). Emergency Care Today.",
  "Carter, L. (2020). Thinking about books (2nd ed.). Routledge. https://doi.org/10.4324/9999999999999",
  "Carter, L. (2020). Thinking about books. Routledge. doi: not available",
  "Trần Thị Lan. (2021). Ảnh hưởng của chatbot tới sinh viên năm nhất. Tạp chí Giáo dục, 12(3), 45-50.",
  "Smith, J. (2010). Deep learning. Nature, 521, 436–444.",
  "Lopez, M. (2023). Teacher burnout and AI grading tools. Educational Researcher. https://educationalresearcher.org/burnout",
  "Lopez, M. (2023). Teacher burnout and AI grading tools. Education Today. Retrieved from https://www.educationtoday.com/x",
  "Lopez, M. (2023). Teacher burnout and AI grading tools (Doctoral dissertation, Stanford University). ProQuest Dissertations Publishing.",
  "Lopez, M. (2023). Teacher burnout and AI grading tools. In Handbook of AI in education (pp. 23-40). Springer.",
  "Lopez, M. (2023). Teacher burnout and AI grading tools. OECD Education Working Papers, No. 291.",
  "Lopez, M. (2023). Teacher burnout and AI grading: Developmental Psychology, American Psychological Association.",
  "Lopez, M. (2023). Teacher burnout and AI grading tools. Sage Open.",
];
for (const raw of ARTICLES) test(`Không nhận nhầm bài báo: ${raw.slice(0, 40)}…${raw.slice(-45)}`, () => assert.equal(typeOf(raw), null));

test("Tên sách để tra không còn dính '(5th ed.)', nhà xuất bản hay tên tổ chức", () => {
  const title = (raw: string) => parseReference(raw).title;
  assert.equal(title(REAL.book[2]), "Research design: Qualitative, quantitative, and mixed methods approaches");
  assert.equal(title(REAL.book[3]), "Publication manual of the American Psychological Association");
  assert.equal(title(REAL.book[6]), "Thinking, fast and slow");
  assert.equal(title(REAL.book[7]), "Social research methods");
  assert.equal(title("Russell S, Norvig P. Artificial intelligence: a modern approach. 4th ed. Hoboken: Pearson; 2021."), "Artificial intelligence: a modern approach");
  assert.equal(title("S. Russell and P. Norvig, Artificial Intelligence: A Modern Approach, 4th ed. Hoboken, NJ, USA: Pearson, 2021."), "Artificial Intelligence: A Modern Approach");
  assert.equal(title(REAL.website[0]), undefined); // "Depression": không được lấy "World Health Organization" làm tên bài
  assert.equal(title(REAL.website[1]), "Depression (major depressive disorder)");
  assert.equal(parseReference(REAL.website[1]).year, undefined);
  assert.equal(title("Carter, L. (2022). Overcrowding in the emergency department (ED). Emergency Care Today."), "Overcrowding in the emergency department (ED)");
});

test("Cách tự kiểm tra: đúng link, và luôn nói rõ nguồn loại này cũng có thể bị bịa", () => {
  const book = selfCheck("book", parseReference(REAL.book[0]), "en");
  assert.match(book.notes[0], /make up/);
  assert.ok(book.links.every((l) => l.url.endsWith("q=Thinking%2C%20fast%20and%20slow")));
  assert.ok(selfCheck("book", parseReference(REAL.book.at(-1)!), "en").links[0].url.endsWith("q=9781400069286"));
  const web = selfCheck("website", parseReference(REAL.website[5]), "vi");
  assert.equal(web.links[0].url, "https://www.abs.gov.au/statistics/people/population/population-census/2021");
  assert.equal(web.links[0].label, "Mở link (abs.gov.au)");
});

// ---------- Cả quá trình tra, với Crossref và OpenAlex giả ----------

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

type Work = { DOI: string; title: string[]; type: string; author: { family: string; given: string }[]; issued: { "date-parts": number[][] } };
function databases(works: Work[]) {
  globalThis.fetch = (async (input: unknown) => {
    const url = new URL(String(input));
    if (url.hostname === "api.openalex.org") {
      return url.pathname === "/works" ? Response.json({ results: [] }) : new Response(null, { status: 404 });
    }
    if (url.pathname === "/works") return Response.json({ message: { items: works } });
    const work = works.find((w) => decodeURIComponent(url.pathname).endsWith(w.DOI));
    return work ? Response.json({ message: work }) : new Response(null, { status: 404 });
  }) as typeof fetch;
}
const KAHNEMAN = REAL.book[0];
const record = (type: string, family: string, title = "Thinking, fast and slow"): Work => ({
  DOI: `10.1/${family.toLowerCase()}`, title: [title], type, author: [{ family, given: "D." }], issued: { "date-parts": [[2011]] },
});
const status = async (raw: string) => (await lookupReference(parseReference(raw))).status;

test("Sách có trong Crossref thì vẫn báo Found", async () => {
  databases([record("book", "Kahneman")]);
  assert.equal(await status(KAHNEMAN), "found");
});

test("Chỉ tìm được bài điểm sách của người khác: báo không kiểm tra được, không so với bài đó", async () => {
  databases([record("journal-article", "Reviewer")]);
  const r = await lookupReference(parseReference(KAHNEMAN));
  assert.equal(r.status, "unsupported");
  assert.equal(r.match, undefined);
});

test("Lỗi thấy khi thử với dữ liệu thật 2026-12-27: bài điểm sách và trang web trùng tên", async () => {
  // OpenAlex có loại "book-review": có chữ "book" nhưng không phải cuốn sách
  databases([record("book-review", "Doyle")]);
  assert.equal(await status(KAHNEMAN), "unsupported");
  // Choice Reviews đăng bài điểm sách không ghi tác giả, từng được báo "Found" thay cho chính cuốn sách
  databases([{ ...record("journal-article", "x"), author: [] }]);
  assert.equal(await status(KAHNEMAN), "unsupported");
  // Báo cáo của tổ chức, bản ghi cũng không có tên người: khớp tên, năm và đúng loại thì vẫn là Found
  databases([{ ...record("report", "x", "Global strategy on digital health 2020-2025"), author: [], issued: { "date-parts": [[2021]] } }]);
  assert.equal(await status(REAL.report[1]), "found");
  // Trang của Mayo Clinic không ghi năm và tác giả, từng được báo "Found" vì trùng tên một chương sách
  databases([record("book-chapter", "Nurse", "Depression/Major Depressive Disorder (MDD)")]);
  assert.equal(await status(REAL.website[1]), "unsupported");
});

test("Có đúng cuốn sách đó nhưng ghi sai tác giả: vẫn báo Check this", async () => {
  databases([record("book", "Kahneman")]);
  assert.equal(await status("Tversky, A. (2011). Thinking, fast and slow. Farrar, Straus and Giroux."), "check");
});

test("Bài báo bịa vẫn là Not found, kèm bước tiếp theo", async () => {
  databases([]);
  const r = await lookupReference(parseReference(ARTICLES[1]));
  assert.equal(r.status, "not_found");
  const said = r.notes.join("\n");
  assert.match(said, /may be a book, a report or a Vietnamese-language source/);
  assert.match(said, /1\. Search the title on Google Scholar\.\n2\. .*\n3\. .*\n4\. If the source has a DOI, add it/);
  assert.match(r.links![0].url, /^https:\/\/scholar\.google\.com\/scholar\?q=Blue%20light/);
  // Đã có DOI mà DOI không tồn tại thì không bảo thêm DOI nữa
  const bad = await lookupReference(parseReference(ARTICLES[26]));
  assert.equal(bad.status, "not_found");
  assert.match(bad.notes.join("\n"), /may be a book, a report or a Vietnamese-language source/);
  assert.doesNotMatch(bad.notes.join("\n"), /add it and check again/);
});

test("Cơ sở dữ liệu không trả lời thì sách cũng là Could not check", async () => {
  globalThis.fetch = (async () => new Response(null, { status: 500 })) as typeof fetch;
  assert.equal(await status(KAHNEMAN), "error");
});

test("Thanh bên bản cũ không biết trạng thái mới: đổi thành Could not check, giữ phần giải thích", async () => {
  databases([]);
  const { results, outcome } = await checkReferences([KAHNEMAN], "en");
  assert.equal(outcome, "title_none");
  assert.equal(forSidebar(results, 2)[0].status, "unsupported");
  const old = forSidebar(results, 1)[0];
  assert.equal(old.status, "error");
  assert.match(old.notes[1], /library catalogue/);
});
