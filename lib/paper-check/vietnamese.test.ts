// Test cho tên người Việt và nguồn tiếng Việt. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { translator } from "../i18n";
import { cite } from "./cite-all";
import { citationText } from "./cite-parts";
import { readSource } from "./cite-source";
import { crossrefFirstAuthor, openAlexFirstAuthor } from "./first-author";
import { withNextStep } from "./reference-lookup";
import { judgeIdMatch, judgeMatch, parseReference } from "./references";
import type { CrossrefPerson, CrossrefWork } from "./sources";
import { firstAuthorName, isVietnameseText, readVietnameseNames, sameVietnameseName } from "./vietnamese";

const TITLE = "Nâng cao chất lượng đào tạo giáo dục đại học";
const read = (given: string | undefined, family: string, title = TITLE) => {
  const n = readVietnameseNames([{ given, family }], title)[0];
  return n && (n.sure ? `${n.family}, ${n.given}` : "?");
};

test("Tên Việt: ba kiểu lưu của Crossref đều ra đúng họ", () => {
  assert.equal(read("Trần Hoàng", "Long"), "Trần, Hoàng Long"); // đảo
  assert.equal(read(undefined, "Lương Thanh Cường"), "Lương, Thanh Cường"); // gộp
  assert.equal(read("Như Quỳnh", "Nguyễn"), "Nguyễn, Như Quỳnh"); // đúng
  assert.equal(read("TẠ", "DUY CÔNG CHIẾN"), "Tạ, Duy Công Chiến");
  assert.equal(read("Hà", "Nguyễn Thị Thu"), "Nguyễn, Thị Thu Hà");
  assert.equal(read(undefined, "ĐÀM TRÍ CƯỜNG"), "Đàm, Trí Cường");
  assert.equal(read(undefined, "VÕ NGỌC YẾN PHƯƠNG*"), "Võ, Ngọc Yến Phương");
});

test("Tên Việt: từ vừa là họ vừa là tên", () => {
  assert.equal(read("Nguyễn Hoàng", "Vũ"), "Nguyễn, Hoàng Vũ");
  assert.equal(read("Hoàng Hải", "Phan"), "Phan, Hoàng Hải");
  assert.equal(read("Hoàng Thị", "Mai"), "Hoàng, Thị Mai");
  assert.equal(read("Thị Phượng", "Lâm"), "Lâm, Thị Phượng");
  assert.equal(read("Đỗ Thị Ngọc", "Lệ"), "Đỗ, Thị Ngọc Lệ"); // "Lệ" không phải họ Lê
  assert.equal(read("Lành Thị", "Ngọc"), "Lành, Thị Ngọc"); // họ hiếm, nhận ra nhờ "Thị"
});

test("Tên Việt: không chắc thì giữ nguyên, trừ khi các đồng tác giả cùng một kiểu", () => {
  assert.equal(read("Hoàng", "Hà"), "?");
  assert.equal(read(undefined, "Văn Phạm Kim Xuyến"), "?");
  const list = readVietnameseNames([{ given: "Hoàng", family: "Hà" }, { given: "Trần Văn", family: "Nam" }], TITLE);
  assert.equal(list[0]?.family, "Hoàng");
});

test("Tên Việt: chỉ áp dụng khi tên bài hoặc tên tác giả có dấu tiếng Việt", () => {
  assert.equal(read("Tran Hoang", "Long", "Online shopping in Vietnam"), null);
  assert.equal(read("Tran Hoang", "Long"), "Tran, Hoang Long");
  assert.equal(read("Trần Hoàng", "Long", "Online shopping in Vietnam"), "Trần, Hoàng Long");
  for (const [given, family] of [["John", "Smith"], ["José", "García"], ["André", "Lefèvre"], ["Yann", "LeCun"]]) {
    assert.equal(read(given, family), null);
    assert.equal(read(given, family, "Deep learning"), null);
  }
  assert.equal(read(undefined, "Bộ Y tế"), null);
  assert.equal(read(undefined, "Đoàn Thanh niên"), null);
  assert.equal(read("Khoa", "KN"), null);
  assert.ok(isVietnameseText("đổi mới giáo dục".normalize("NFD")));
  assert.ok(!isVietnameseText("L'éducation à l'école") && !isVietnameseText("Educação e formação"));
});

test("So tác giả: bỏ qua dấu, chữ hoa và thứ tự họ tên", () => {
  for (const cited of ["Trần Hoàng Long", "Tran, H. L.", "Long, T. H.", "TRẦN HOÀNG LONG", "Trần HL", "H. L. Trần", "Trần, Hoàng Long", "Long", "Trần, L."]) {
    assert.ok(sameVietnameseName(cited, "Trần Hoàng Long"), cited);
  }
  for (const cited of ["Trần, V. A.", "Nguyễn, H. L.", "Smith, J.", "Hoàng, V. T."]) {
    assert.ok(!sameVietnameseName(cited, "Trần Hoàng Long"), cited);
  }
  assert.ok(sameVietnameseName("Dam, T. C.", "Đàm Trí Cường"));
});

test("Lấy tên tác giả đầu trong trích dẫn", () => {
  assert.equal(firstAuthorName("Trần, H. L., Nguyễn, T. Q. N., & Đỗ, T. Y. N. (2023). Tên bài."), "Trần, H. L.");
  assert.equal(firstAuthorName("Trần Hoàng Long, Nguyễn Thị Quế Như (2023). Tên bài."), "Trần Hoàng Long");
  assert.equal(firstAuthorName("Trần, Nguyễn, & Lê (2023). Tên bài."), "Trần");
  assert.equal(firstAuthorName("Trần HL, Nguyễn TQN. Tên bài. 2023"), "Trần HL");
  assert.equal(firstAuthorName("Bộ Y tế (2020). Tên bài."), undefined);
});

// ---------- Năm DOI chị Lucy đưa: tên và năm chép từ Crossref ngày 2026-12-27 ----------

const REAL: { doi: string; year: number; title: string; authors: CrossrefPerson[]; apa: string; cited: string[] }[] = [
  {
    doi: "10.34238/tnu-jst.7974", year: 2023,
    title: "NGHIÊN CỨU CÁC YẾU TỐ ẢNH HƯỞNG ĐẾN QUYẾT ĐỊNH MUA HÀNG TRỰC TUYẾN TRÊN SHOPEE CỦA SINH VIÊN TRƯỜNG ĐẠI HỌC ĐỒNG THÁP",
    authors: [{ given: "Trần Hoàng", family: "Long" }, { given: "Nguyễn Thị Quế", family: "Như" }, { given: "Đỗ Thị Yến", family: "Nhi" }, { given: "Huỳnh Quốc", family: "Tuấn" }],
    apa: "Trần, H. L., Nguyễn, T. Q. N., Đỗ, T. Y. N., & Huỳnh, Q. T. (2023).",
    cited: ["Trần, H. L., & Nguyễn, T. Q. N.", "Tran, H. L.", "Long, T. H.", "Trần Hoàng Long"],
  },
  {
    doi: "10.34238/tnu-jst.8566", year: 2023,
    title: "NÂNG CAO CHẤT LƯỢNG GIÁO DỤC ĐẠI HỌC Ở VIỆT NAM TRONG BỐI CẢNH HỘI NHẬP HIỆN NAY",
    authors: [{ given: "Dương Thị", family: "Hợp" }],
    apa: "Dương, T. H. (2023).",
    cited: ["Dương, T. H.", "Duong, T. H.", "Hợp, D. T.", "Dương Thị Hợp"],
  },
  {
    doi: "10.46242/jstiuh.v58i04.4494", year: 2022,
    title: "CÁC YẾU TỐ ẢNH HƯỞNG ĐẾN Ý ĐỊNH MUA LẠI TRỰC TUYẾN CỦA SINH VIÊN TẠI THÀNH PHỐ HỒ CHÍ MINH",
    authors: [{ family: "ĐÀM TRÍ CƯỜNG" }],
    apa: "Đàm, T. C. (2022).",
    cited: ["Đàm, T. C.", "Dam, T. C.", "Cường, Đ. T.", "Đàm Trí Cường"],
  },
  {
    doi: "10.59394/qlnn.340.2024.841", year: 2024,
    title: "Nâng cao chất lượng đào tạo giáo dục đại học tại Học viện Hành chính Quốc gia",
    authors: [{ family: "Lương Thanh Cường" }],
    apa: "Lương, T. C. (2024).",
    cited: ["Lương, T. C.", "Luong, T. C.", "Cường, L. T.", "Lương Thanh Cường"],
  },
  {
    doi: "10.26459/hueunijssh.v132i6d.6878", year: 2023,
    title: "CÁC YẾU TỐ ẢNH HƯỞNG ĐẾN QUYẾT ĐỊNH MUA SẮM TRỰC TUYẾN CỦA SINH VIÊN TRƯỜNG DU LỊCH – ĐẠI HỌC HUẾ",
    authors: [{ given: "Như Quỳnh", family: "Nguyễn" }, { given: "Thị Ngân", family: "Võ" }],
    apa: "Nguyễn, N. Q., & Võ, T. N. (2023).",
    cited: ["Nguyễn, N. Q., & Võ, T. N.", "Nguyen, N. Q.", "Quỳnh, N. N.", "Nguyễn Như Quỳnh"],
  },
];
const work = (x: { doi: string; year: number; title: string; authors: CrossrefPerson[] }): CrossrefWork => ({
  DOI: x.doi, type: "journal-article", title: [x.title], author: x.authors, issued: { "date-parts": [[x.year]] }, "container-title": ["Tạp chí"], volume: "1", page: "1-2",
});
const missing = { status: "missing" } as const;

test("Năm DOI thật: APA ra đúng họ, và cả bốn cách viết tên đều ra Found", () => {
  for (const x of REAL) {
    const apa = cite("apa", x.doi, { status: "ok", data: work(x) }, missing)!;
    assert.ok(citationText(apa).startsWith(x.apa), citationText(apa));
    const c = { doi: x.doi, title: x.title, year: x.year, ...crossrefFirstAuthor(x.authors, x.title) };
    for (const who of x.cited) {
      const ref = parseReference(`${who} (${x.year}). ${x.title.toLowerCase()}. Tạp chí.`);
      assert.equal(judgeMatch(ref, c).status, "found", `${who} ${x.doi}`);
      assert.equal(judgeIdMatch(ref, c).status, "found", `${who} ${x.doi}`);
    }
    const wrong = judgeMatch(parseReference(`Phan, V. B. (${x.year}). ${x.title.toLowerCase()}. Tạp chí.`), c, "vi");
    assert.equal(wrong.status, "check");
    assert.match(wrong.notes[0], /trích dẫn ghi Phan, V\. B\., bài tìm được ghi/);
  }
});

test("OpenAlex chỉ có tên đầy đủ: vẫn ra đúng họ", () => {
  const first = (display_name: string, title: string) => openAlexFirstAuthor([{ author: { display_name } }], title);
  assert.deepEqual(first("Dam Tri Cuong", TITLE), { firstAuthor: "Dam", vietnameseAuthor: "Dam Tri Cuong" });
  assert.deepEqual(first("Như Quỳnh Nguyễn", TITLE), { firstAuthor: "Nguyễn", vietnameseAuthor: "Nguyễn Như Quỳnh" });
  assert.deepEqual(first("Yann LeCun", "Deep learning"), { firstAuthor: "LeCun" });
});

test("Không chắc đâu là họ: trích dẫn giữ tên cũ và nhắc kiểm tra", () => {
  const w = work({ doi: "10.1/x", year: 2020, title: TITLE, authors: [{ given: "Hoàng", family: "Hà" }] });
  const s = readSource("10.1/x", { status: "ok", data: w }, missing, translator("vi"))!;
  assert.deepEqual(s.authors, [{ family: "Hà", initials: "H", given: "Hoàng" }]);
  assert.match(s.notes[0], /đâu là họ trong tên: Hoàng Hà/);
});

test("Not found: nguồn tiếng Việt có câu nhắc riêng, nguồn khác có câu chung và cách tự tra", () => {
  const next = (raw: string, locale: "en" | "vi") => withNextStep({ raw, status: "not_found", notes: [] }, parseReference(raw), locale).notes.join(" ");
  const vi = "Nguyễn, V. A. (2021). Ảnh hưởng của mạng xã hội đến kết quả học tập. Luận văn thạc sĩ, Đại học Huế.";
  assert.match(next(vi, "vi"), /^Nhiều luận văn, giáo trình và tạp chí Việt Nam không có trong kho dữ liệu này, nên không tìm thấy chưa có nghĩa là bịa\. Hãy tìm tên bài trên Google Scholar hoặc trang của tạp chí\./);
  assert.match(next(vi, "en"), /^Many Vietnamese theses, textbooks and journals/);
  const en = "Nguyễn, V. A. (2021). Midnight prompting and essay originality in first-year cohorts. Journal of Essays, 3(1).";
  assert.match(next(en, "vi"), /^Có thể đây là sách, báo cáo hoặc nguồn tiếng Việt.*Cách tự tra:/);
  assert.match(next(en, "en"), /^It may be a book.*How to look it up yourself:/);
});
