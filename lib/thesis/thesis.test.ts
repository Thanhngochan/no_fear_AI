// Soát luận văn: đọc file Word, định dạng kế thừa, và các lỗi trình bày
import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, deflateRawSync } from "node:zlib";
import { checkThesis, inEnglish, type Finding } from "./check";
import { exampleDoc } from "./example";
import { readDocx, readParts } from "./docx";
import { answersAsText, EMPTY, KINDS, missingParts, questionsFor } from "./questions";
import { ME_KEY } from "../check-visits";
import { recordThesisUse } from "./use-count";
import { NO_RULE, PRESETS, type Rule } from "./rules";

const LONG = "Đây là một đoạn văn đủ dài để trang coi là phần nội dung của luận văn, không phải đề mục hay bìa.";
const RULE: Rule = { font: "Times New Roman", sizeFrom: 13, sizeTo: 13, line: 1.5, top: 2, bottom: 2, left: 3.5, right: 2 };

const STYLES = `<w:styles><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:asciiTheme="minorHAnsi" w:hAnsiTheme="minorHAnsi"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:line="360" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="u1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="u2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Mucluc1"><w:name w:val="toc 1"/></w:style></w:styles>`;
const THEME = `<a:theme><a:themeElements><a:fontScheme><a:majorFont><a:latin typeface="Cambria"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme></a:themeElements></a:theme>`;
const SECT = `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:bottom="1134" w:left="1985" w:right="1134" w:gutter="0"/></w:sectPr>`;

const p = (text: string, { style = "", ppr = "", rpr = "" } = {}) =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${ppr}</w:pPr><w:r><w:rPr>${rpr}</w:rPr><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
const xml = (body: string) => `<?xml version="1.0"?><w:document><w:body>${body}${SECT}</w:body></w:document>`;
const read = (body: string) => readParts(xml(body), STYLES, THEME);
const find = (body: string, id: string, rule = RULE): Finding | undefined =>
  checkThesis(read(body), rule).flatMap((g) => g.findings).find((f) => f.id === id);

function zip(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const locals: Buffer[] = [];
  const index: Buffer[] = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text);
    const packed = deflateRawSync(raw);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(8, 8);
    head.writeUInt32LE(crc32(raw), 14);
    head.writeUInt32LE(packed.length, 18);
    head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(at, 42);
    locals.push(head, Buffer.from(name), packed);
    index.push(entry, Buffer.from(name));
    at += 30 + name.length + packed.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...locals, ...index, end]));
}

test("đọc file .docx đã nén", async () => {
  const doc = await readDocx(zip({ "word/document.xml": xml(p(LONG)), "word/styles.xml": STYLES, "word/theme/theme1.xml": THEME, "docProps/app.xml": "<Properties><Pages>65</Pages></Properties>" }));
  assert.equal(doc.pages, 65);
  assert.equal(doc.paras[0].text, LONG);
  assert.equal(doc.paras[0].runs[0].size, 13);
});

test("file không phải .docx thì báo rõ", async () => {
  await assert.rejects(readDocx(new Uint8Array(Buffer.from("%PDF-1.7 không phải file Word"))), { reason: "not-docx" });
  await assert.rejects(readDocx(zip({ "a.txt": "x" })), { reason: "not-docx" });
});

test("bài đúng quy định thì không báo lỗi trình bày", () => {
  for (const id of ["font", "size", "line", "margins"]) assert.equal(find(p(LONG), id)?.level, "good", id);
});

test("phông theo chủ đề và phông gắn thẳng vào chữ", () => {
  const theme = read(p(LONG, { rpr: `<w:rFonts w:asciiTheme="minorHAnsi" w:hAnsiTheme="minorHAnsi"/>` }));
  assert.equal(theme.paras[0].runs[0].ascii, "Calibri");
  const f = find(p(LONG) + p(LONG, { rpr: `<w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>` }), "font");
  assert.equal(f?.level, "red");
  assert.equal(f?.count, 1);
  assert.match(f!.detail, /Arial \(50%\)/);
});

test("chữ có dấu mang phông khác chữ không dấu", () => {
  const f = find(p(LONG, { rpr: `<w:rFonts w:ascii="Times New Roman" w:hAnsi="Calibri"/>` }), "font");
  assert.match(f!.detail, /Calibri/);
});

test("cỡ chữ và giãn dòng khác quy định", () => {
  assert.match(find(p(LONG, { rpr: `<w:sz w:val="24"/>` }), "size")!.detail, /12/);
  assert.match(find(p(LONG, { ppr: `<w:spacing w:line="312" w:lineRule="auto"/>` }), "line")!.detail, /1,3 dòng/);
  assert.match(find(p(LONG, { ppr: `<w:spacing w:line="400" w:lineRule="exact"/>` }), "line")!.detail, /cố định 20 pt/);
});

test("không nhập quy định thì chỉ xem có thống nhất không", () => {
  assert.equal(find(p(LONG), "font", NO_RULE)?.level, "info");
  assert.equal(find(p(LONG) + p(LONG) + p(LONG, { rpr: `<w:sz w:val="28"/>` }), "size", NO_RULE)?.level, "caution");
});

test("lề sai chỉ nêu cạnh sai", () => {
  assert.equal(find(p(LONG), "margins", { ...RULE, top: 3 })?.title, "Lề cần sửa: trên 3 cm");
});

test("đề mục nhảy số, và đề mục chưa dùng Heading", () => {
  const h = (t: string) => p(t, { style: "u2" });
  assert.equal(find(h("1.1 Lý do") + h("1.2 Mục tiêu"), "order"), undefined);
  assert.match(find(h("1.1 Lý do") + h("1.3 Mục tiêu") + p(LONG), "order")!.spots[0].text, /chờ số 1\.2/);
  assert.equal(find(p("1.1 Lý do") + p("1.2 Mục tiêu"), "headings")?.count, 2);
  // Mục lục không bị tính là đề mục trùng
  assert.equal(find(p("1.1 Lý do", { style: "Mucluc1" }) + h("1.1 Lý do") + h("1.2 Mục tiêu"), "order"), undefined);
});

test("bảng trùng số và bảng không được nhắc tới", () => {
  const body = p("Bảng 2.1. Cơ cấu lao động") + p("Bảng 2.1 cho thấy lao động nữ chiếm đa số.") + p("Bảng 2.2. Doanh thu");
  assert.equal(find(body, "caption-order"), undefined);
  assert.deepEqual(find(body, "caption-silent")?.spots.map((s) => s.text), ["Bảng 2.2. Doanh thu"]);
  assert.equal(find(body + p("Số liệu ở bảng 2.1 và 2.2 đều tăng."), "caption-silent"), undefined);
  assert.equal(find(p("Hình 1. A") + p("Hình 1. B"), "caption-order")?.count, 1);
  // "Bảng 2.10" không phải là nhắc tới bảng 2.1
  assert.equal(find(p("Bảng 2.1. Cơ cấu") + p("Xem bảng 2.10 ở dưới."), "caption-silent")?.count, 1);
});

test("câu chữ: lặp từ, dấu cách, tham chiếu hỏng; từ láy thì để yên", () => {
  assert.equal(find(p("Kết quả của của bài này luôn luôn tăng dần dần."), "doubled")?.count, 1);
  assert.equal(find(p("Kết quả tốt , rõ ràng."), "punctuation")?.count, 1);
  assert.equal(find(p("Tăng 1,5 lần; xem http://a.vn/b,c."), "doubled"), undefined);
  assert.equal(find(p("Xem Error! Reference source not found."), "broken")?.level, "red");
  assert.ok(find(p("Việt Nam".normalize("NFD")), "accents"));
});

test("số ở kết luận không có trong các chương", () => {
  const body = p("Chương 2. Kết quả", { style: "u1" }) + p("Tỉ lệ hài lòng là 62,5%.") + p("KẾT LUẬN", { style: "u1" });
  assert.equal(find(body + p("Có 62.5% hài lòng."), "figures")?.level, "good");
  const f = find(body + p("Có 65,2% hài lòng."), "figures");
  assert.equal(f?.level, "red");
  assert.match(f!.spots[0].text, /^65,2/);
});

test("còn dấu vết sửa bài; chữ đã xoá không được tính", () => {
  const doc = read(`<w:p><w:ins><w:r><w:t>mới</w:t></w:r></w:ins><w:del><w:r><w:delText>cũ</w:delText></w:r></w:del></w:p>`);
  assert.equal(doc.paras[0].text, "mới");
  assert.equal(doc.tracked, 2);
});

test("mẫu quy định nào cũng có nguồn và đủ số", () => {
  for (const { id, source, rule } of PRESETS) {
    assert.match(source, /^https:\/\/\S+\.edu(?:\.vn)?\//, id);
    assert.ok(Object.values(rule).every(Boolean), id);
  }
});

test("tập trả lời: nhắc phần còn thiếu", () => {
  assert.equal(missingParts(EMPTY), null);
  assert.equal(missingParts({ point: "Vì sinh viên ngủ ít.", proof: "Bảng 2.1", limit: "Chỉ một trường." })?.length, 0);
  assert.match(missingParts({ point: "Vì sinh viên ngủ ít.", proof: "phần thực trạng", limit: "x" })![0], /chưa chỉ rõ chỗ/);
  for (const k of KINDS) assert.equal(new Set(questionsFor(k.id).map((q) => q.id)).size, 9);
  const [q] = questionsFor("survey");
  assert.equal(answersAsText([q], { [q.id]: { ...EMPTY, point: "Vì…" } }), `${q.ask}\nÝ chính: Vì…`);
});

test("mục lục cũ: đề mục đổi tên và đề mục mới thêm", () => {
  const toc = (t: string) => `<w:p><w:pPr><w:pStyle w:val="Mucluc1"/></w:pPr><w:r><w:t>${t}</w:t></w:r><w:r><w:tab/></w:r><w:r><w:t>5</w:t></w:r></w:p>`;
  const h = (t: string) => p(t, { style: "u2" });
  const list = toc("1.1 Lý do chọn đề tài") + toc("1.2 Mục tiêu") + toc("1.3 Phạm vi");
  assert.equal(find(list + h("1.1 Lý do chọn đề tài") + h("1.2 Mục tiêu") + h("1.3 Phạm vi"), "toc")?.level, "good");
  // Word tự đánh số: số có trong mục lục mà không có trong chữ của đề mục
  assert.equal(find(list + h("Lý do chọn đề tài") + h("Mục tiêu") + h("Phạm vi"), "toc")?.level, "good");
  const f = find(list + h("1.1 Lý do chọn đề tài") + h("1.2 Mục tiêu nghiên cứu") + h("1.3 Phạm vi"), "toc");
  assert.equal(f?.level, "red");
  assert.equal(f?.count, 2);
});

test("chữ viết tắt chưa giải thích", () => {
  const use = (w: string) => p(`Các yếu tố trong mô hình ${w} có ảnh hưởng rõ tới ý định mua hàng của sinh viên năm cuối.`);
  assert.equal(find(use("TAM") + use("TAM"), "abbreviations")?.count, 1);
  assert.equal(find(use("TAM") + use("TAM") + p("Mô hình chấp nhận công nghệ (TAM)"), "abbreviations"), undefined);
  assert.equal(find(use("TAM") + use("TAM") + p("TAM"), "abbreviations"), undefined);
  assert.equal(find(use("GDP") + use("GDP") + use("II") + use("II"), "abbreviations"), undefined);
});

test("xưng hô và dấu thập phân lẫn lộn", () => {
  assert.equal(find(p("Trong chương này, em đã khảo sát 50 người.") + p("Sau đó tôi tiến hành phân tích."), "self")?.level, "caution");
  assert.equal(find(p("Em đã khảo sát trẻ em đã đi học.") + p("Chúng em", { style: "u1" }), "self"), undefined);
  assert.equal(find(p("LỜI CẢM ƠN", { style: "u1" }) + p("Em xin gửi lời tới thầy cô.") + p("CHƯƠNG 1", { style: "u1" }) + p("Tôi tiến hành khảo sát."), "self"), undefined);
  assert.ok(find(p("Tăng 12,5% rồi giảm 3.2%."), "decimal"));
  assert.equal(find(p("Mục 2.1 tăng 12,5%."), "decimal"), undefined);
});

test("kết luận không nói hạn chế", () => {
  const end = (extra: string) => p("KẾT LUẬN", { style: "u1" }) + p(LONG.repeat(4) + extra);
  assert.equal(find(end(""), "limits")?.level, "caution");
  assert.equal(find(end("Hạn chế của bài là cỡ mẫu nhỏ."), "limits"), undefined);
});

test("đếm lượt dùng: mỗi loại mỗi ngày một lần, bỏ qua máy của mình", () => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  assert.equal(recordThesisUse(store, "file", "2027-01-01"), true);
  assert.equal(recordThesisUse(store, "file", "2027-01-01"), false);
  assert.equal(recordThesisUse(store, "answer", "2027-01-01"), true);
  assert.equal(recordThesisUse(store, "file", "2027-01-02"), true);
  m.set(ME_KEY, "1");
  assert.equal(recordThesisUse(store, "file", "2027-01-03"), false);
});

const EN = "This paragraph is long enough to count as part of the main text of an essay or a thesis.";
const findEn = (body: string, id: string) => checkThesis(read(body), NO_RULE, "en").flatMap((g) => g.findings).find((f) => f.id === id);

test("nhận ra bài viết bằng tiếng Anh, kể cả khi có tên người Việt", () => {
  assert.equal(inEnglish(read(p(EN.repeat(3)) + p("Nguyễn Văn An, Hà Nội"))), true);
  assert.equal(inEnglish(read(p(LONG))), false);
  assert.equal(inEnglish(read(p(LONG.normalize("NFD")))), false);
});

test("bài tiếng Anh: a/an, từ nối, danh từ không đếm được, viết tắt kiểu nói", () => {
  const body = (x: string) => p(EN) + p(x);
  assert.equal(findEn(body("It is a important step in an university."), "articles")?.count, 2);
  assert.equal(findEn(body("It took an hour at a university in a European city, a one-off case, an honest answer."), "articles"), undefined);
  assert.equal(findEn(body("Previous researches gave many informations."), "uncountable")?.count, 2);
  assert.equal(findEn(body("She researches sleep."), "uncountable"), undefined);
  assert.equal(findEn(body("Although the sample is small, but it is useful."), "links")?.count, 1);
  assert.equal(findEn(body("Although it is small, it is useful. We did this because it is cheap, so far."), "links"), undefined);
  assert.equal(findEn(body("It’s clear that we don't know the students' names."), "contractions")?.count, 2);
  assert.equal(findEn(body("He said “it’s fine” to us."), "contractions"), undefined);
  // Lời báo theo ngôn ngữ của trang, lỗi thì theo ngôn ngữ của bài
  assert.match(find(body("It is a important step."), "articles", NO_RULE)!.title, /nhầm/);
  assert.equal(find(p(LONG) + p("Nhóm a em thích."), "articles", NO_RULE), undefined);
});

test("bài tiếng Anh: chính tả Anh và Mỹ", () => {
  assert.ok(checkThesis(read(p(EN) + p("The colour changed.") + p("The color stayed.")), NO_RULE, "en").flatMap((g) => g.findings).find((f) => f.id.startsWith("spelling")));
  const ids = checkThesis(read(p(EN) + p("We organize and analyse colour; the analyses agree with the World Health Organization.")), NO_RULE, "en").flatMap((g) => g.findings.map((f) => f.id));
  assert.ok(!ids.some((id) => id.startsWith("spelling")));
});

test("bài tiếng Anh: bảng, hình, kết luận", () => {
  const body = p(EN) + p("Table 2.1. Sample") + p("Table 2.1 shows the sample.") + p("Fig. 1. Model") + p("Figure 2. Result") + p("Figures 1 and 2 show this.");
  assert.equal(findEn(body, "captions")?.level, "good");
  assert.match(findEn(body + p("Table 2.3. Age"), "caption-order")!.spots[0].text, /expected Table 2\.2/);
  const end = p("Chapter 2. Results", { style: "u1" }) + p("The rate was 62.5% overall.") + p("Chapter 5: Conclusion", { style: "u1" });
  assert.equal(findEn(end + p("About 65.2% agreed."), "figures")?.level, "red");
  assert.equal(findEn(end + p(EN.repeat(5)), "limits")?.level, "info");
  assert.equal(findEn(end + p(`${EN.repeat(5)} Further research is needed.`), "limits"), undefined);
});

test("bản tiếng Anh không còn chữ tiếng Việt, và bài mẫu có lỗi để xem", () => {
  for (const locale of ["en", "vi"] as const) {
    const found = checkThesis(exampleDoc(locale), NO_RULE, locale);
    const text = JSON.stringify(found);
    assert.equal(/[ăđơưạảấầậắệếềộốồợớờụủứừự]/i.test(text), locale === "vi");
    assert.ok(found.flatMap((g) => g.findings).filter((f) => f.level === "red").length >= 1, locale);
    assert.ok(found.flatMap((g) => g.findings).filter((f) => f.level === "good").length >= 1, locale);
  }
});
