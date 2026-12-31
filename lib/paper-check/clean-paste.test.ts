// Dán thẳng câu trả lời của ChatGPT: markdown, logo, tên trang và ghi chú không được làm hỏng nguồn thật. Chạy: npm test
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanLine, cleanLines } from "./clean-paste";
import { toLines } from "./citations";
import { parseDoi } from "./doi";
import { lookupReference } from "./reference-lookup";
import { parseReference, splitReferences } from "./references";
import { batchText, pickSendable, splitEssay, toBatches } from "./split-essay";

// Nguyên văn phần chị Lucy dán ngày 2026-12-31
const SEABROOK = String.raw`**7.** Seabrook, E. M., Kern, M. L., & Rickard, N. S. (2016). Social networking sites, depression, and anxiety: A systematic review. *JMIR Mental Health, 3*(4), e50. [https://doi.org/10.2196/mental.5842](https://doi.org/10.2196/mental.5842?utm_source=chatgpt.com)

- Phân tích các nghiên cứu về mạng xã hội.&#x20;

  [image](https://www.google.com/s2/favicons?domain=https://pubmed.ncbi.nlm.nih.gov\&sz=32)

  PubMed+1`;
const SEABROOK_CLEAN =
  "Seabrook, E. M., Kern, M. L., & Rickard, N. S. (2016). Social networking sites, depression, and anxiety: A systematic review. JMIR Mental Health, 3(4), e50. https://doi.org/10.2196/mental.5842";

// Đúng những gì máy chủ nhận được sau khi người dùng bấm "Kiểm tra"
function sent(text: string) {
  const s = splitEssay(text);
  const { send, held } = pickSendable(s.references);
  return { refs: toBatches(s.references, send).flatMap((b) => splitReferences(batchText(s.references, b))), held, confidence: s.confidence };
}

test("Lỗi 2026-12-31: nguồn Seabrook dán từ ChatGPT ra đúng một nguồn, đúng DOI", () => {
  // Kèm biến thể bị mã hoá thêm một lần, và xuống dòng kiểu Windows
  for (const text of [SEABROOK, SEABROOK.replace(/&/g, "&amp;"), SEABROOK.replace(/\n/g, "\r\n")]) {
    assert.deepEqual(sent(text), { refs: [SEABROOK_CLEAN], held: [], confidence: "high" });
  }
  const ref = parseReference(sent(SEABROOK).refs[0]);
  assert.deepEqual([ref.id, ref.firstAuthor, ref.year], [{ kind: "doi", doi: "10.2196/mental.5842" }, "Seabrook", 2016]);
  assert.equal(ref.title, "Social networking sites, depression, and anxiety: A systematic review");
});

test("Nhiều nguồn: mỗi nguồn một mục, ghi chú và tên trang không thành nguồn", () => {
  const item = (n: number) => SEABROOK.replace("**7.**", `**${n}.**`).replace("Seabrook", `Seabrook${"abc"[n % 3]}`);
  const text = Array.from({ length: 30 }, (_, i) => item(i + 1)).join("\n\n");
  const out = sent(text);
  assert.deepEqual([out.refs.length, out.held.length, out.confidence], [30, 0, "high"]);
  assert.ok(out.refs.every((r) => parseReference(r).id?.kind === "doi"));
});

test("Link markdown: mỗi dòng giữ một link", () => {
  const cases: [string, string][] = [
    ["A. [https://doi.org/10.1000/x](https://doi.org/10.1000/x?utm_source=chatgpt.com)", "A. https://doi.org/10.1000/x"],
    ["[10.1016/S0140-6736(97)11096-0](https://doi.org/10.1016/S0140-6736(97)11096-0)", "10.1016/S0140-6736(97)11096-0"],
    ["([https://doi.org/10.1016/S0140-6736(97)11096-0](https://doi.org/10.1016/S0140-6736%2897%2911096-0))", "(https://doi.org/10.1016/S0140-6736(97)11096-0)"],
    // Tên bài là link: chữ ở nguyên chỗ, link xuống cuối
    ["Smith, J. (2020). [Phones at bedtime](https://doi.org/10.1000/x). *Journal A, 2*(1), 3–8.", "Smith, J. (2020). Phones at bedtime. Journal A, 2(1), 3–8. https://doi.org/10.1000/x"],
    // Link nhãn rút gọn thì lấy địa chỉ thật
    ["A. [https://doi.org/10.1000/…](https://doi.org/10.1000/xyz)", "A. https://doi.org/10.1000/xyz"],
    ["Smith, J. (2020). Title. https://doi.org/10.1000/x ([PubMed](https://pubmed.ncbi.nlm.nih.gov/123/?utm_source=chatgpt.com))", "Smith, J. (2020). Title. https://doi.org/10.1000/x"],
    ["Smith, J. (2020). Title. ([link](https://doi.org/10.1000/x))", "Smith, J. (2020). Title. https://doi.org/10.1000/x"],
    ["Title. [PubMed+1](https://pubmed.ncbi.nlm.nih.gov/123/)", "Title."],
    ["Title. ![logo](https://example.com/a.png) https://doi.org/10.1000/x PubMed+2", "Title.  https://doi.org/10.1000/x"],
    ["WHO. (2022). <https://www.who.int/a?id=5&utm_source=chatgpt.com&lang=en>", "WHO. (2022). https://www.who.int/a?id=5&lang=en"],
    ["Title. :contentReference[oaicite:3]{index=3}", "Title."],
  ];
  for (const [raw, clean] of cases) assert.equal(cleanLine(raw), clean, raw);
  // Ngoặc vuông không phải link thì giữ nguyên
  for (const same of ["Smith, J. (2020). Title [Preprint]. OSF.", "[3] A. Vaswani et al., 2017.", "[Review of the book X] (2019)."]) assert.equal(cleanLine(same), same);
});

test("Chữ đậm, chữ nghiêng, ký tự mã hoá, dấu gạch chéo ngược", () => {
  const cases: [string, string][] = [
    ["**7.** Smith", "7. Smith"],
    ["7\\. Smith \\[Preprint\\]", "7. Smith [Preprint]"],
    ["***Nature*, 521**(7553)", "Nature, 521(7553)"],
    ["_Nature_, 521", "Nature, 521"],
    ["Kern &amp; Rickard&#x20;(2016)&nbsp;A&#39;s", "Kern & Rickard (2016) A's"],
    ["* Smith, J.", "- Smith, J."],
    ["A 2*3 and 2 * 3 design", "A 2*3 and 2 * 3 design"],
    ["https://doi.org/10.1000/a_b_c", "https://doi.org/10.1000/a_b_c"],
    ["R&D; AT&T &copy2;", "R&D; AT&T &copy2;"],
  ];
  for (const [raw, clean] of cases) assert.equal(cleanLine(raw), clean, raw);
});

test("Tên trang chỉ bị bỏ khi có số đếm hoặc đứng ngay dưới logo; tiêu đề danh mục thì không", () => {
  const logo = "[image](https://www.google.com/s2/favicons?domain=https://x.org&sz=32)";
  assert.deepEqual(cleanLines(["PubMed+1", "PubMed Central+2PubMed+2", "ScienceDirect+3Nature"]), ["", "", ""]);
  assert.deepEqual(cleanLines([logo, "", "ScienceDirect", "Kết luận"]), ["", "", "", "Kết luận"]);
  assert.deepEqual(cleanLines([logo, "References"]), ["", "References"]);
  assert.deepEqual(cleanLines(["PubMed"]), ["PubMed"]);
  assert.deepEqual(cleanLines(["Text ([PubMed][1]).", '[1]: https://pubmed.ncbi.nlm.nih.gov/1?utm_source=chatgpt.com "Title"']), ["Text.", ""]);
  // Trích dẫn có dấu cộng không phải tên trang
  const cells = "Smith, J. (2020). CD4+1 cells. Journal A, 2(1), 3–8.";
  assert.deepEqual(cleanLines([cells]), [cells]);
});

test("Làm sạch lần thứ hai không đổi gì, và số dòng luôn giữ nguyên", () => {
  const once = toLines(SEABROOK);
  assert.equal(once.length, SEABROOK.split("\n").length);
  assert.deepEqual(toLines(once.join("\n")), once);
});

test("DOI: bỏ ký tự thừa của markdown và utm, giữ ngoặc thuộc về DOI", () => {
  const lancet = "10.1016/s0140-6736(97)11096-0";
  const cases: [string, string][] = [
    ["[https://doi.org/10.2196/mental.5842](https://doi.org/10.2196/mental.5842?utm_source=chatgpt.com)", "10.2196/mental.5842"],
    ["https://doi.org/10.2196/mental.5842](", "10.2196/mental.5842"],
    ["https://doi.org/10.2196/mental.5842&utm_source=chatgpt.com", "10.2196/mental.5842"],
    ["(https://doi.org/10.2196/mental.5842).**", "10.2196/mental.5842"],
    ["10.1016/S0140-6736(97)11096-0", lancet],
    ["[https://doi.org/10.1016/S0140-6736(97)11096-0](https://doi.org/10.1016/S0140-6736(97)11096-0?utm_source=chatgpt.com)", lancet],
    ["(https://doi.org/10.1016/S0140-6736(97)11096-0)]", lancet],
    ["Trials with 99% accuracy. https://doi.org/10.1016/S0140-6736%2897%2911096-0", lancet],
    // DOI của Ecology có cả ngoặc vuông
    ["10.1890/0012-9658(2006)87[1451:ATRE]2.0.CO;2", "10.1890/0012-9658(2006)87[1451:atre]2.0.co;2"],
  ];
  for (const [raw, doi] of cases) assert.equal(parseDoi(raw), doi, raw);
});

const SMITH = "Smith, J., & Lee, K. (2020). Phones at bedtime. Journal A, 29(2), 44–59.";
const TRAN = "Tran, H. (2017). No effect of phones. Journal A, 26(3), 20–28.";

test("Danh sách mà chính các nguồn được gạch đầu dòng: giữ nguồn, bỏ ghi chú thụt vào", () => {
  for (const mark of ["-", "*", "•"]) {
    const text = `${mark} ${SMITH}\n  ${mark} Nói về giấc ngủ của học sinh.\n${mark} ${TRAN}\n  ${mark} Không thấy tác động.`;
    assert.deepEqual([sent(text).refs, sent(text).held], [[SMITH, TRAN], []], mark);
  }
  // Gạch đầu dòng ngang hàng với các nguồn, nhưng thiếu năm: có thể là một nguồn, nên vẫn báo cho người dùng
  const odd = sent(`- ${SMITH}\n- Sapiens, Harari, Vintage.\n- ${TRAN}`);
  assert.deepEqual([odd.refs.length, odd.held.length], [2, 1]);
});

test("Gạch đầu dòng chỉ có DOI thì gắn vào nguồn phía trên; ghi chú xuống dòng không dính vào nguồn", () => {
  const text = `1. ${SMITH}\n   - DOI: [10.1000/x](https://doi.org/10.1000/x)\n   - Ghi chú dài,\n     viết tiếp ở dòng dưới.\n2. ${TRAN}`;
  assert.deepEqual(sent(text).refs, [`${SMITH} 10.1000/x`, TRAN]);
});

test("Dán cả bài viết kèm danh sách markdown: không câu nào của bài được gửi đi, và trích dẫn trong bài vẫn còn", () => {
  const essay = `## Mở bài\n\nQQQ Nhiều sinh viên dùng điện thoại **trên giường** ([Smith & Lee, 2020](https://doi.org/10.1000/x)).\n\n- QQQ Ý thứ nhất là điều này không đúng (Tran, 2017).\n\n## Tài liệu tham khảo\n\n**1.** ${SMITH}\n\n- QQQ ghi chú.\n\n**2.** ${TRAN}`;
  const s = splitEssay(essay);
  assert.deepEqual(sent(essay).refs, [SMITH, TRAN]);
  assert.ok(!sent(essay).refs.join().includes("QQQ"));
  assert.match(s.body.map((p) => p.text).join("\n"), /trên giường \(Smith & Lee, 2020\)[^]*\(Tran, 2017\)/);
});

// ---------- DOI không ra thì tìm theo tên bài ----------

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const REAL = {
  DOI: "10.2196/mental.5842",
  title: ["Social Networking Sites, Depression, and Anxiety: A Systematic Review"],
  type: "journal-article",
  "container-title": ["JMIR Mental Health"],
  issued: { "date-parts": [[2016, 11, 23]] },
  author: [{ given: "Elizabeth M", family: "Seabrook" }, { given: "Margaret L", family: "Kern" }],
};
// Crossref giả chỉ có đúng một bài (hoặc không trả lời lượt tìm theo tên); OpenAlex không có gì
function crossrefWith(work: typeof REAL & { "updated-by"?: object[] }, search: number = 200) {
  globalThis.fetch = (async (input: unknown) => {
    const { hostname, pathname } = new URL(String(input));
    if (hostname === "api.openalex.org") {
      if (pathname !== "/works") return new Response(null, { status: 404 });
      return search === 200 ? Response.json({ results: [] }) : new Response(null, { status: search });
    }
    if (hostname !== "api.crossref.org") return new Response(null, { status: 404 });
    if (pathname === "/works") return search === 200 ? Response.json({ message: { items: [work] } }) : new Response(null, { status: search });
    return decodeURIComponent(pathname).endsWith(work.DOI) ? Response.json({ message: work }) : new Response(null, { status: 404 });
  }) as typeof fetch;
}
const wrongDoi = SEABROOK_CLEAN.replace("mental.5842", "mental.9999");
const look = (raw: string, locale: "en" | "vi" = "en") => lookupReference(parseReference(raw), locale);

test("DOI sai nhưng tên bài, tác giả và năm khớp: Cần xem lại, kèm DOI đúng", async () => {
  crossrefWith(REAL);
  const [en, vi] = [await look(wrongDoi), await look(wrongDoi, "vi")];
  assert.equal(en.status, "check");
  assert.match(en.notes[0], /^Paper found, check the DOI\. /);
  assert.match(vi.notes[0], /^Tìm thấy bài, kiểm tra lại DOI\. /);
  assert.equal(en.match?.doi, REAL.DOI);
  assert.deepEqual(en.compare?.filter((r) => r.differs), [{ field: "doi", cited: "10.2196/mental.9999", found: REAL.DOI, differs: true }]);
  // Trích dẫn để chép có DOI đúng
  assert.match(JSON.stringify(en.citations?.apa), /mental\.5842/);
  // DOI đúng thì vẫn là "Found", như trước
  assert.equal((await look(SEABROOK_CLEAN)).status, "found");
});

test("Thiếu một trong ba điều kiện thì vẫn là Not found", async () => {
  crossrefWith(REAL);
  for (const raw of [
    wrongDoi.replace("Seabrook, E. M.", "Johnson, P."),
    wrongDoi.replace("(2016)", "(2011)"),
    wrongDoi.replace("Social networking sites, depression, and anxiety: A systematic review", "Late-night chatbot use and essay originality in accounting cohorts"),
    "https://doi.org/10.2196/mental.9999",
  ]) {
    const r = await look(raw);
    assert.equal(r.status, "not_found", raw);
    assert.match(r.notes[0], /^This DOI was not found/, raw);
  }
});

test("DOI sai mà bài đã bị rút lại: vẫn báo rút lại trước, kèm chuyện DOI", async () => {
  crossrefWith({ ...REAL, "updated-by": [{ DOI: "10.1/r", type: "retraction", updated: { "date-parts": [[2020, 1, 2]] } }] });
  const r = await look(wrongDoi);
  assert.equal(r.status, "retracted");
  assert.match(r.notes.at(-1)!, /^Paper found, check the DOI\. /);
});

test("Không tìm được theo tên vì mất kết nối: nói rõ, không im lặng", async () => {
  crossrefWith(REAL, 500);
  const r = await look(wrongDoi);
  assert.equal(r.status, "not_found");
  assert.ok(r.notes.some((n) => /tried to search by title/.test(n)));
});
