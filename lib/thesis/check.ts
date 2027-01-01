// Soát một luận văn đã đọc từ file Word: trình bày, bảng hình, câu chữ, con số.
// Chỉ có hàm thuần. Nguyên tắc: thà bỏ sót còn hơn báo nhầm, và chỗ nào đoán thì nói rõ là nên xem lại.
import { LIST_HEADING } from "../paper-check/citations";
import { translator, type Locale, type Translate } from "../i18n";
import type { Doc, Para } from "./docx";
import type { Rule } from "./rules";

export type Level = "red" | "caution" | "good" | "info";
// near: đề mục gần nhất phía trên, vì file Word không ghi số trang
export type Spot = { text: string; near: string };
export type Finding = { id: string; level: Level; title: string; detail: string; spots: Spot[]; count: number };
export type Group = { name: string; findings: Finding[] };

const MAX_SPOTS = 4;
const round = (n: number) => Math.round(n * 100) / 100;
const clip = (s: string, n = 110) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s\S*$/, "")}…` : t;
};
const LETTER = /[\p{L}\d]/u;

const VIETNAMESE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/giu;
/** Bài viết bằng tiếng Anh? Bài tiếng Việt có khoảng một phần tư chữ cái mang dấu riêng, bài tiếng Anh chỉ có ở tên người. */
export function inEnglish(doc: Doc): boolean {
  const text = doc.paras.map((p) => p.text).join(" ").normalize("NFC");
  return (text.match(VIETNAMESE)?.length ?? 0) < letters(text) * 0.06;
}

// locale: ngôn ngữ của lời báo; english: ngôn ngữ của bài được soát. Hai thứ này không đi cùng nhau.
type Ctx = { t: Translate; locale: Locale; english: boolean; num: (n: number) => string; spot: (p: Para, text?: string) => Spot };

export function checkThesis(doc: Doc, rule: Rule, locale: Locale = "vi"): Group[] {
  const near = headingsAbove(doc.paras);
  const t = translator(locale);
  const c: Ctx = {
    t,
    locale,
    english: inEnglish(doc),
    num: (n) => t(String(round(n)), String(round(n)).replace(".", ",")),
    spot: (p, text = p.text) => ({ text: clip(text), near: near.get(p) ?? "" }),
  };
  return [
    { name: t("Layout", "Trình bày"), findings: layout(doc, rule, c) },
    { name: t("Headings, tables and figures", "Đề mục, bảng và hình"), findings: [...headings(doc.paras, c), ...contents(doc.paras, c), ...captions(doc.paras, c)] },
    { name: t("Wording", "Câu chữ"), findings: wording(doc, c) },
    { name: t("Summary and conclusion", "Tóm tắt và kết luận"), findings: [...numbers(doc.paras, c), ...limits(doc.paras, c)] },
  ];
}

function make(id: string, level: Level, title: string, detail: string, spots: Spot[] = []): Finding {
  return { id, level, title, detail, spots: spots.slice(0, MAX_SPOTS), count: spots.length };
}

function headingsAbove(paras: Para[]): Map<Para, string> {
  const out = new Map<Para, string>();
  let last = "";
  for (const p of paras) {
    if (!p.toc && p.text.trim() && (p.heading || handNumber(p))) last = clip(p.text, 70);
    out.set(p, last);
  }
  return out;
}

// Đoạn văn của phần viết: bỏ bìa, mục lục, bảng, đề mục, chú thích bảng hình
const isProse = (p: Para) =>
  !p.toc && !p.inTable && !p.heading && !p.captionStyle && !readCaption(p) && !/^(?:center|right|end)$/.test(p.align) && p.text.trim().length >= 60;

// ---------- Trình bày ----------

function layout(doc: Doc, rule: Rule, c: Ctx): Finding[] {
  const { t, spot, num } = c;
  const out: Finding[] = [];
  const prose = doc.paras.filter(isProse);
  if (!prose.length) return [make("prose", "info", t("No paragraphs to check", "Không thấy đoạn văn nào để soát"), t("This file is almost all tables, pictures or text boxes.", "File này hầu như chỉ có bảng, hình hoặc chữ trong khung."))];

  // Phông: đếm theo từng ký tự, vì chữ có dấu và chữ không dấu có thể mang hai phông khác nhau
  const everything = doc.paras.filter((p) => !p.toc && p.text.trim());
  const fonts = tally(everything, (p) =>
    p.runs.flatMap((r) => {
      const plain = [...r.text].filter((c) => LETTER.test(c) && c < "\u0080").length;
      const marked = [...r.text].filter((c) => LETTER.test(c) && c >= "\u0080").length;
      return [
        { value: r.ascii, weight: plain, text: r.text },
        { value: r.hAnsi, weight: marked, text: r.text },
      ];
    }),
  );
  out.push(
    compare({
      id: "font",
      what: t("Font", "Phông chữ"),
      parts: fonts,
      ok: rule.font ? (v) => same(v, rule.font) : null,
      wanted: rule.font,
      show: (v) => v,
      fix: t("In Word, select that text and choose the font again. If only a few words differ, they were probably pasted from somewhere else.", "Trong Word, bôi đen đoạn đó rồi chọn lại phông. Nếu chỉ vài chữ bị lệch, thường là do dán từ nơi khác vào."),
      c,
    }),
  );

  const sizes = tally(prose, (p) => p.runs.map((r) => ({ value: r.size, weight: letters(r.text), text: r.text })));
  const { sizeFrom, sizeTo } = rule;
  const low = sizeFrom ?? sizeTo;
  const high = sizeTo ?? sizeFrom;
  out.push(
    compare({
      id: "size",
      what: t("Font size in the main text", "Cỡ chữ phần nội dung"),
      parts: sizes,
      ok: low !== null && high !== null ? (v) => v >= low && v <= high : null,
      wanted: low === high ? num(low ?? 0) : t(`${num(low ?? 0)} to ${num(high ?? 0)}`, `${num(low ?? 0)} đến ${num(high ?? 0)}`),
      show: num,
      fix: t("Change the size in the Normal style so the whole document follows, instead of fixing each paragraph.", "Sửa cỡ chữ ở kiểu Normal để cả bài đổi theo, thay vì sửa từng đoạn."),
      c,
    }),
  );

  const lines = tally(prose, (p) => [
    // Số âm: giãn dòng cố định theo pt
    { value: "times" in p.line ? round(p.line.times) : -round(p.line.points), weight: 1, text: p.text },
  ]);
  const target = rule.line;
  const lineName = (v: number) => (v > 0 ? t(`${num(v)} lines`, `${num(v)} dòng`) : t(`exactly ${num(-v)} pt`, `cố định ${num(-v)} pt`));
  out.push(
    compare({
      id: "line",
      what: t("Line spacing", "Giãn dòng"),
      parts: lines,
      ok: target === null ? null : (v) => v > 0 && Math.abs(v - target) <= 0.02,
      wanted: lineName(target ?? 0),
      show: lineName,
      fix: t("Select the paragraph, open Paragraph, Line spacing, choose Multiple and type the number.", "Bôi đen đoạn, vào Paragraph, Line spacing, chọn Multiple rồi gõ số."),
      c,
    }),
  );

  out.push(...margins(doc, rule, prose, c));

  if (doc.pages) {
    out.push(make("pages", "info", t(`Word counts ${doc.pages} pages`, `Word đếm ${doc.pages} trang`), t("This includes the cover, contents and appendices. Many assignments limit only the main text, so check what yours counts.", "Con số này tính cả bìa, mục lục và phụ lục. Nhiều khoa giới hạn số trang của riêng phần nội dung, nên bạn xem khoa mình cho bao nhiêu.")));
  }

  const ragged = prose.filter((p) => p.align !== "both" && p.align !== "distribute");
  if (ragged.length && ragged.length < prose.length * 0.5) {
    out.push(
      make("align", "caution", t(`${ragged.length} ${ragged.length === 1 ? "paragraph is" : "paragraphs are"} not justified`, `${ragged.length} đoạn chưa căn đều hai bên`), t("Most of the document is justified, so these stand out. Select them and press Ctrl+J.", "Phần lớn bài đang căn đều, nên các đoạn này trông lệch hẳn. Bôi đen rồi nhấn Ctrl+J."), ragged.map((p) => spot(p))),
    );
  }

  if (doc.tracked || doc.comments) {
    const what = [doc.tracked ? t("tracked changes", "dấu vết sửa bài (Track Changes)") : "", doc.comments ? t(`${doc.comments} ${doc.comments === 1 ? "comment" : "comments"}`, `${doc.comments} bình luận`) : ""].filter(Boolean).join(t(" and ", " và "));
    out.push(make("tracked", "red", t(`The file still has ${what}`, `File còn ${what}`), t("Open the Review tab, accept or reject every change and delete the comments before you submit or print.", "Vào thẻ Review, chấp nhận hoặc bỏ hết các thay đổi và xoá bình luận trước khi nộp hay in.")));
  }
  return out;
}

const letters = (s: string) => [...s].filter((c) => LETTER.test(c)).length;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

type Part<V> = { value: V; weight: number; text: string; para: Para };

function tally<V>(paras: Para[], read: (p: Para) => { value: V; weight: number; text: string }[]): Part<V>[] {
  return paras.flatMap((para) => read(para).filter((x) => x.weight > 0).map((x) => ({ ...x, para })));
}

function compare<V extends string | number>(x: {
  id: string;
  what: string;
  parts: Part<V>[];
  ok: ((v: V) => boolean) | null;
  wanted: string;
  show: (v: V) => string;
  fix: string;
  c: Ctx;
}): Finding {
  const { t, spot } = x.c;
  const total = x.parts.reduce((n, p) => n + p.weight, 0);
  const by = new Map<V, number>();
  for (const p of x.parts) by.set(p.value, (by.get(p.value) ?? 0) + p.weight);
  const ranked = [...by].sort((a, b) => b[1] - a[1]);
  const share = (n: number) => (n / total > 0.99 ? t("over 99%", "hơn 99%") : n / total < 0.01 ? t("under 1%", "dưới 1%") : `${Math.round((n / total) * 100)}%`);
  const main = ranked[0][0];
  // Chưa nhập quy định: chỉ xem cả bài có thống nhất không, so với kiểu dùng nhiều nhất
  const ok = x.ok ?? ((v: V) => v === main);
  const wrong = x.parts.filter((p) => !ok(p.value));
  const off = ranked.filter(([v]) => !ok(v));
  if (!wrong.length) {
    return make(x.id, x.ok ? "good" : "info", `${x.what}: ${x.show(main)}`, x.ok ? t("Matches the rules you entered, from start to finish.", "Đúng quy định bạn nhập, từ đầu đến cuối.") : t("The same all the way through. Compare it with your assignment's rules.", "Cả bài thống nhất. Bạn so lại với quy định của khoa nhé."));
  }
  const list = off.slice(0, 3).map(([v, n]) => `${x.show(v)} (${share(n)})`).join(", ");
  // Mỗi đoạn chỉ nêu một lần
  const seen = new Set<Para>();
  const spots = wrong.filter((p) => !seen.has(p.para) && seen.add(p.para)).map((p) => spot(p.para, letters(p.text) >= 12 ? p.text : p.para.text));
  return x.ok
    ? make(x.id, "red", t(`${x.what}: some of it is not ${x.wanted}`, `${x.what}: có chỗ không phải ${x.wanted}`), t(`Found ${list}. ${x.fix}`, `Đang thấy ${list}. ${x.fix}`), spots)
    : make(x.id, "caution", t(`${x.what} is not consistent`, `${x.what} chưa thống nhất`), t(`Mostly ${x.show(main)}, but also ${list}. ${x.fix}`, `Phần lớn là ${x.show(main)}, nhưng còn ${list}. ${x.fix}`), spots);
}

function margins(doc: Doc, rule: Rule, prose: Para[], c: Ctx): Finding[] {
  const { t, num } = c;
  const used = [...new Set(prose.map((p) => p.section))].flatMap((i) => doc.sections[i] ?? []);
  // Trang xoay ngang thì bốn lề đổi chỗ cho nhau, không so được
  const upright = used.filter((s) => s.width && s.width <= s.height);
  if (!upright.length) return [];
  const out: Finding[] = [];
  const is = (s: (typeof upright)[number], w: number, h: number) => Math.abs(s.width - w) <= 0.15 && Math.abs(s.height - h) <= 0.15;
  // Giấy Letter dùng ở Mỹ, nên bản tiếng Anh không coi là lỗi
  if (upright.some((s) => !is(s, 21, 29.7) && !(c.locale === "en" && is(s, 21.59, 27.94)))) {
    out.push(make("paper", "red", t("The paper size is not A4", "Khổ giấy chưa phải A4"), t("Open Layout, Size, choose A4 and apply it to the whole document.", "Vào Layout, Size, chọn A4, và chọn áp dụng cho cả tài liệu (Whole document).")));
  }
  const sides = [
    [t("top", "trên"), "top"],
    [t("bottom", "dưới"), "bottom"],
    [t("left", "trái"), "left"],
    [t("right", "phải"), "right"],
  ] as const;
  const describe = (s: (typeof upright)[number]) => sides.map(([name, key]) => `${name} ${num(s[key])}`).join(", ");
  const wrong = sides.filter(([, key]) => rule[key] !== null && upright.some((s) => Math.abs(s[key] - rule[key]!) > 0.06));
  const kinds = [...new Set(upright.map(describe))];
  const now = kinds.slice(0, 3).join(t("; or ", "; hoặc "));
  const asked = sides.some(([, key]) => rule[key] !== null);
  if (wrong.length) {
    const want = wrong.map(([name, key]) => `${name} ${num(rule[key]!)}`).join(", ");
    out.push(make("margins", "red", t(`Margins to fix: ${want} cm`, `Lề cần sửa: ${want} cm`), t(`The file uses ${now} cm. Open Layout, Margins, Custom Margins, and apply to the whole document.`, `File đang đặt lề ${now} cm. Vào Layout, Margins, Custom Margins, rồi chọn áp dụng cho cả tài liệu.`)));
  } else if (!asked && kinds.length > 1) {
    out.push(make("margins", "caution", t("Margins differ between sections", "Lề không giống nhau giữa các phần"), t(`Found: ${now} cm.`, `Đang có: ${now} cm.`)));
  } else {
    out.push(make("margins", asked ? "good" : "info", t(`Margins: ${now} cm`, `Lề: ${now} cm`), asked ? t("Matches the rules you entered.", "Đúng quy định bạn nhập.") : t("Compare them with your assignment's rules.", "Bạn so lại với quy định của khoa nhé.")));
  }
  return out;
}

// ---------- Đề mục ----------

const HAND = /^\s*(\d{1,2}(?:\.\d{1,2}){1,4})\.?\s+(?=\p{Lu})/u;
const TOC_LINE = /(?:\t|\.{3,}|…)\s*\d+\s*$/;
const handNumber = (p: Para) => (!p.toc && !p.inTable && p.text.length < 160 && !TOC_LINE.test(p.text) ? p.text.match(HAND)?.[1] : undefined);

function headings(paras: Para[], c: Ctx): Finding[] {
  const { t, spot } = c;
  const out: Finding[] = [];
  const typed = paras.flatMap((p) => {
    const number = handNumber(p);
    return number ? [{ p, number }] : [];
  });
  const plain = typed.filter(({ p }) => !p.heading);
  if (plain.length) {
    out.push(
      make(
        "headings",
        "caution",
        t(`${plain.length} ${plain.length === 1 ? "heading does" : "headings do"} not use a Heading style`, `${plain.length} đề mục chưa dùng kiểu Heading`),
        t("An automatic table of contents will skip them. Apply Heading 2 or Heading 3, then update the table.", "Mục lục tự động sẽ bỏ sót các đề mục này, nên dễ lệch với bài. Chọn Heading 2 hoặc Heading 3 cho chúng, rồi cập nhật mục lục."),
        plain.map(({ p }) => spot(p)),
      ),
    );
  }

  // Word tự đánh số thì số không nằm trong chữ, không kiểm được thứ tự (và Word cũng không đánh sai)
  if (!paras.some((p) => p.heading && p.heading > 1 && p.autoNumber)) {
    const jumps: Spot[] = [];
    const groups = new Map<string, { last: number; count: number; p: Para }>();
    for (const { p, number } of typed) {
      const cut = number.lastIndexOf(".");
      const parent = number.slice(0, cut);
      const n = Number(number.slice(cut + 1));
      const g = groups.get(parent);
      const expected = g ? g.last + 1 : 1;
      if (n !== expected && !(n === 0 && !g)) jumps.push(spot(p, t(`${clip(p.text, 80)} (expected ${parent}.${expected})`, `${clip(p.text, 80)} (chờ số ${parent}.${expected})`)));
      groups.set(parent, { last: n, count: (g?.count ?? 0) + 1, p: g?.p ?? p });
    }
    if (jumps.length) {
      out.push(make("order", "red", t(`${jumps.length} heading ${jumps.length === 1 ? "number skips or repeats" : "numbers skip or repeat"}`, `${jumps.length} đề mục đánh số nhảy hoặc trùng`), t("Check the numbers here and in the table of contents.", "Xem lại số thứ tự ở các mục này, và cả mục lục."), jumps));
    }
    const lonely = [...groups.values()].filter((g) => g.count === 1);
    if (lonely.length && !jumps.length) {
      out.push(
        make(
          "lonely",
          "info",
          t(`${lonely.length} ${lonely.length === 1 ? "section has" : "sections have"} only one subsection`, `${lonely.length} nhóm chỉ có một mục con`),
          t("Many departments want at least two: if there is a 2.1.1, there should be a 2.1.2. Merge it, or add another.", "Nhiều trường yêu cầu mỗi nhóm có ít nhất hai mục con: có 2.1.1 thì phải có 2.1.2. Nếu khoa bạn cũng vậy thì gộp lại, hoặc tách thêm."),
          lonely.map((g) => spot(g.p)),
        ),
      );
    }
  }
  const dotted = paras.filter((p) => p.heading && !p.toc && /[\p{L}\d)]\.\s*$/u.test(p.text));
  if (dotted.length) out.push(make("heading-dot", "info", t(`${dotted.length} ${dotted.length === 1 ? "heading ends" : "headings end"} with a period`, `${dotted.length} đề mục có dấu chấm ở cuối`), t("Headings normally have no period at the end.", "Đề mục thường không có dấu chấm cuối dòng."), dotted.map((p) => spot(p))));
  if (!out.length && typed.length) out.push(make("headings", "good", t("Heading numbers run in order", "Đề mục đánh số liền nhau"), t(`Checked ${typed.length} headings.`, `Đã xem ${typed.length} đề mục.`)));
  return out;
}

// ---------- Mục lục ----------

// Bỏ số trang ở cuối và số thứ tự ở đầu, vì Word tự đánh số thì số không nằm trong chữ của đề mục
const PAGE_AT_END = /(?:\t|\.{3,}|…|\s{2,})\s*(?:\d+|[ivxl]+)\s*$/i;
const titleOf = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/^\s*(?:(?:chương|phần|chapter)\s+(?:\d+|[ivxl]+)|\d+(?:\.\d+)*(?=[.\s)])|[ivxl]+(?=[.)]))/u, "")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();

function contents(paras: Para[], c: Ctx): Finding[] {
  const { t, spot } = c;
  const entries = paras.filter((p) => p.toc && PAGE_AT_END.test(p.text));
  if (entries.length < 3) return [];
  const real = new Set(paras.filter((p) => !p.toc && p.text.length < 300).map((p) => titleOf(p.text)));
  const listed = new Set(entries.map((p) => titleOf(p.text.replace(PAGE_AT_END, ""))));
  const gone = entries.filter((p) => !real.has(titleOf(p.text.replace(PAGE_AT_END, ""))));
  // Mục lục có thể chỉ lấy tới cấp 2, nên chỉ xét những cấp mà phần lớn đề mục đã có trong đó
  const missing: Para[] = [];
  for (let level = 1; level <= 4; level++) {
    const own = paras.filter((p) => p.heading === level && !p.toc && titleOf(p.text) && !/^(?:mục lục|(?:table of )?contents)$/.test(titleOf(p.text)));
    const out = own.filter((p) => !listed.has(titleOf(p.text)));
    if (out.length < own.length / 2) missing.push(...out);
  }
  if (!gone.length && !missing.length) return [make("toc", "good", t("The table of contents matches the headings", "Mục lục khớp với đề mục trong bài"), t("Still update the page numbers one last time before you submit.", "Số trang thì bạn vẫn nên cập nhật lại lần cuối trước khi in."))];
  return [
    make(
      "toc",
      "red",
      t("The table of contents does not match the document", "Mục lục chưa khớp với bài"),
      `${[gone.length ? t(`${gone.length} ${gone.length === 1 ? "line is" : "lines are"} no longer in the document`, `${gone.length} dòng trong mục lục không còn trong bài`) : "", missing.length ? t(`${missing.length} ${missing.length === 1 ? "heading is" : "headings are"} missing from the table`, `${missing.length} đề mục chưa có trong mục lục`) : ""].filter(Boolean).join(", ")}. ${t("Right-click the table of contents, choose Update Field, then Update entire table.", "Bấm chuột phải vào mục lục, chọn Update Field, rồi Update entire table.")}`,
      [...gone.map((p) => ({ text: t(`In the contents: ${clip(p.text.replace(PAGE_AT_END, ""))}`, `Trong mục lục: ${clip(p.text.replace(PAGE_AT_END, ""))}`), near: "" })), ...missing.map((p) => spot(p))],
    ),
  ];
}

// ---------- Bảng và hình ----------

const KIND = String.raw`(Bảng|Hình|Biểu đồ|Sơ đồ|Đồ thị|Table|Figure|Fig\.?|Chart|Diagram|Graph)`;
const CAPTION = new RegExp(String.raw`^\s*${KIND}\s*(\d+(?:[.\-–]\d+)*)\s*(.*)$`, "iu");

function readCaption(p: Para): { kind: string; number: string } | null {
  if (p.toc || p.heading || p.text.length > 260 || TOC_LINE.test(p.text)) return null;
  const m = p.text.match(CAPTION);
  if (!m) return null;
  // "Bảng 2.1 cho thấy..." là câu văn; "Bảng 2.1. Cơ cấu..." hay "Bảng 2.1 Cơ cấu..." là tên bảng
  if (!p.captionStyle && !/^(?:[.:–—-]|\p{Lu}|$)/u.test(m[3])) return null;
  const kind = /^fig/i.test(m[1]) ? "Figure" : m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
  return { kind, number: m[2].replace(/[-–]/g, ".") };
}

function captions(paras: Para[], c: Ctx): Finding[] {
  const { t, spot } = c;
  const found = paras.flatMap((p, i) => {
    const c = readCaption(p);
    return c ? [{ ...c, p, i }] : [];
  });
  if (!found.length) return [];
  const out: Finding[] = [];

  const jumps: Spot[] = [];
  const last = new Map<string, number>();
  for (const { kind, number, p } of found) {
    const cut = number.lastIndexOf(".");
    const key = `${kind} ${number.slice(0, cut + 1)}`;
    const n = Number(number.slice(cut + 1));
    const expected = (last.get(key) ?? 0) + 1;
    if (n !== expected) jumps.push(spot(p, t(`${clip(p.text, 80)} (expected ${key}${expected})`, `${clip(p.text, 80)} (chờ số ${key}${expected})`)));
    last.set(key, n);
  }
  if (jumps.length) out.push(make("caption-order", "red", t(`${jumps.length} table or figure ${jumps.length === 1 ? "number skips or repeats" : "numbers skip or repeat"}`, `${jumps.length} bảng hoặc hình đánh số nhảy hoặc trùng`), t("Fix the number, then update your lists of tables and figures.", "Sửa số, rồi cập nhật danh mục bảng, danh mục hình."), jumps));

  const rest = paras.filter((p) => !p.toc && !found.some((f) => f.p === p));
  const text = rest.map((p) => p.text).join("\n").toLowerCase();
  const silent = found.filter(({ kind, number }) => {
    const n = number.replace(/\./g, String.raw`\s?[.\-–]\s?`);
    // "Bảng 2.1 và 2.2", "hình 3.1, 3.2": số đứng sau cũng được tính
    return !new RegExp(String.raw`${kind === "Figure" ? "fig" : kind.toLowerCase()}[^\n]{0,40}?(?<![\d.])${n}(?!\d|[.\-–]\d)`, "u").test(text);
  });
  if (silent.length) {
    out.push(
      make(
        "caption-silent",
        "caution",
        t(`${silent.length} ${silent.length === 1 ? "table or figure is" : "tables or figures are"} never mentioned in the text`, `${silent.length} bảng hoặc hình không được nhắc tới trong bài`),
        t("Add a sentence such as “Table 2.1 shows…”, then say what it proves.", "Thêm một câu dẫn, ví dụ “Bảng 2.1 cho thấy…”, rồi nói bảng đó chứng minh điều gì. Đây cũng là chỗ hội đồng hay hỏi."),
        silent.map(({ p }) => spot(p)),
      ),
    );
  }

  const filled = (p: Para) => p.text.trim() !== "" || p.drawing;
  const misplaced = found.filter(({ kind, p, i }) => {
    if (p.inTable || p.drawing) return false;
    const before = paras.slice(Math.max(0, i - 3), i).reverse().find(filled);
    const after = paras.slice(i + 1, i + 4).find(filled);
    return kind === "Bảng" || kind === "Table" ? Boolean(before?.inTable && !after?.inTable) : Boolean(after?.drawing && !before?.drawing);
  });
  if (misplaced.length) {
    out.push(
      make("caption-place", "caution", t(`${misplaced.length} table or figure ${misplaced.length === 1 ? "title looks" : "titles look"} misplaced`, `${misplaced.length} tên bảng hoặc tên hình có vẻ đặt sai phía`), t("Table titles usually go above the table and figure titles below. In APA 7 both go above, so check your style.", "Thường thì tên bảng nằm trên bảng, tên hình nằm dưới hình. Bạn xem khoa mình có vậy không."), misplaced.map(({ p }) => spot(p))),
    );
  }
  if (!out.length) out.push(make("captions", "good", t("Tables and figures are numbered in order and mentioned in the text", "Bảng và hình đánh số liền nhau, đều được nhắc tới"), t(`Checked ${found.length} tables and figures.`, `Đã xem ${found.length} bảng và hình.`)));
  return out;
}

// ---------- Câu chữ ----------

// Chỉ những từ không bao giờ viết đôi; từ láy như "luôn luôn", "dần dần" thì để yên
const DOUBLED = /(?<![\p{L}\p{M}])(của|là|và|các|những|được|trong|cho|với|này|một|để|từ|theo|bị|tại|về|nhưng|hoặc|cũng|the|of|and|are|for|with|from|this|was|were)\s+\1(?![\p{L}\p{M}])/giu;
// "to to", "an an" có nghĩa trong tiếng Việt, nên chỉ tìm trong bài tiếng Anh
const DOUBLED_EN = /(?<![\p{L}\p{M}’'-])(to|in|is|on|at|by|an|as|be)\s+\1(?![\p{L}\p{M}’'-])/giu;
const LONG = { vi: 80, en: 45 };

function wording({ paras }: Doc, c: Ctx): Finding[] {
  const { t, spot, english } = c;
  const max = english ? LONG.en : LONG.vi;
  const out: Finding[] = [];
  const list = paras.findLastIndex((p) => !p.toc && LIST_HEADING.test(p.text.trim()));
  // Danh mục tài liệu tham khảo có dấu câu và chữ viết tắt riêng, không soát ở đây
  const body = (list < 0 ? paras : paras.slice(0, list)).filter((p) => !p.toc && p.text.trim());
  const around = (p: Para, at: number) => spot(p, (at > 35 ? "…" : "") + p.text.slice(Math.max(0, at - 35), at + 60));
  const scan = (re: RegExp, from = body) => from.flatMap((p) => Array.from(p.text.matchAll(re), (m) => around(p, m.index)));

  const broken = scan(/Error! (?:Reference source not found|Bookmark not defined|No text of specified style)[^\n]{0,20}/gi, paras);
  if (broken.length) out.push(make("broken", "red", t(`${broken.length} Word error ${broken.length === 1 ? "message" : "messages"} in the text`, `${broken.length} chỗ hiện dòng báo lỗi của Word`), t("A link to a table, figure or section was lost. Insert it again with References, Cross-reference, or type the right number.", "Tham chiếu tới bảng, hình hoặc mục đã bị mất. Chèn lại bằng References, Cross-reference, hoặc gõ thẳng số đúng."), broken));

  // Dấu tiếng Việt bị tách rời khỏi chữ: nhìn gần giống nhưng dễ vỡ chữ khi in
  const split = scan(/\p{L}[\u0300-\u0303\u0306\u0309\u031b\u0323]+/gu);
  if (split.length) {
    const where = [...new Map(split.map((s) => [s.text, s])).values()];
    out.push(make("accents", "caution", t("Some accented letters are split in two (decomposed Unicode)", "Có chữ tiếng Việt bị tách dấu (Unicode tổ hợp)"), t("Usually from pasting out of a PDF or a Mac. Accents can shift when printed or opened elsewhere. Type these words again.", "Thường do dán từ PDF hay từ máy Mac. Chữ dễ bị lệch dấu khi in hoặc khi mở trên máy khác. Gõ lại các chữ này."), where));
  }

  const doubled = [...scan(DOUBLED), ...(english ? scan(DOUBLED_EN) : [])];
  if (doubled.length) out.push(make("doubled", "caution", t(`${doubled.length} repeated ${doubled.length === 1 ? "word" : "words"}`, `${doubled.length} chỗ lặp từ`), t("Delete one of them.", "Xoá bớt một từ."), doubled));

  const spaceBefore = scan(/(?<=[\p{L}\d)”"])[ \u00a0]+[,;:!?.](?=\s|$)/gu);
  const noSpace = scan(/(?<=\p{Ll})[,;](?=\p{L})/gu);
  const spacing = [...spaceBefore, ...noSpace];
  if (spacing.length) out.push(make("punctuation", "caution", t(`${spacing.length} spacing ${spacing.length === 1 ? "mistake" : "mistakes"} around punctuation`, `${spacing.length} chỗ sai dấu cách quanh dấu câu`), t("No space before a comma or period, one space after.", "Dấu phẩy, dấu chấm viết liền chữ trước, cách chữ sau một dấu cách."), spacing));

  const double = scan(/(?<=\S) {2,}(?=\S)/g, body.filter((p) => isProse(p)));
  if (double.length) out.push(make("spaces", "caution", t(`${double.length} ${double.length === 1 ? "place has" : "places have"} extra spaces`, `${double.length} chỗ thừa dấu cách`), t("In Word press Ctrl+H, find two spaces, replace with one, and repeat until there are none.", "Trong Word nhấn Ctrl+H, tìm hai dấu cách, thay bằng một, lặp lại tới khi còn 0."), double));

  const long = body.filter(isProse).flatMap((p) =>
    p.text
      .split(/(?<=[.!?…;:])\s+(?=[\p{Lu}“"(\d•+-])/u)
      .map((s) => ({ s, n: s.split(/\s+/).filter((w) => LETTER.test(w)).length }))
      .filter(({ n }) => n > max)
      .map(({ s }) => spot(p, s)),
  );
  if (long.length) out.push(make("long", "info", t(`${long.length} ${long.length === 1 ? "sentence is" : "sentences are"} longer than ${max} words`, `${long.length} câu dài hơn ${max} ${english ? "từ" : "tiếng"}`), t("Long sentences are hard to follow. Try one sentence for the point and one for the evidence.", "Câu quá dài khó đọc và khó bảo vệ. Thử tách thành một câu nêu ý, một câu nêu bằng chứng."), long));

  out.push(...abbreviations(body, paras, c), ...mixed(body, c), ...(english ? englishOnly(body, c) : []));

  if (!out.length) out.push(make("wording", "good", t("No typing mistakes of the kinds this page looks for", "Không thấy lỗi gõ nào trong những loại trang này biết tìm"), t("It does not check spelling word by word, so still read it through once.", "Trang chưa soát chính tả từng từ, nên bạn vẫn cần đọc lại một lượt.")));
  return out;
}

const SHORT = /(?<![\p{L}\d.-])[A-ZĐ]{2,6}(?![\p{L}\d])/gu;
const WELL_KNOWN = new Set("GDP USD VND EUR HCM TP UBND THPT THCS ĐH PGS GS TS ThS CNTT WTO WHO UNESCO ASEAN FDI SPSS AI PDF USB OK NXB ISO UK US USA EU UN IT TV CEO COVID HIV DNA RNA NASA BBC IELTS TOEFL APA MLA ANOVA".split(" "));

// Chữ viết tắt dùng từ hai lần mà không thấy chỗ giải thích: "(ABC)", "ABC (...)", "ABC: ..." hay một ô trong bảng chữ viết tắt
function abbreviations(body: Para[], paras: Para[], c: Ctx): Finding[] {
  const { t, spot } = c;
  const uses = new Map<string, Para[]>();
  for (const p of body.filter(isProse)) {
    if (p.text === p.text.toUpperCase()) continue;
    for (const [word] of p.text.matchAll(SHORT)) {
      if (!WELL_KNOWN.has(word) && !/^[IVXLC]+$/.test(word)) uses.set(word, [...(uses.get(word) ?? []), p]);
    }
  }
  const texts = paras.filter((p) => !p.toc).map((p) => p.text.trim());
  const explained = (w: string) => {
    const re = new RegExp(String.raw`\((?:[^()]{0,80}[\s,;:–-])?${w}s?(?![\p{L}\d])|(?<![\p{L}\d])${w}(?:\s*\(\s*\p{L}|\s*[:=–\t]\s*\p{L}|\s+là viết tắt|\s+(?:stands for|is short for))`, "u");
    return texts.some((t) => t === w || re.test(t));
  };
  const unknown = [...uses].filter(([w, at]) => at.length >= 2 && !explained(w));
  if (!unknown.length) return [];
  return [
    make(
      "abbreviations",
      "caution",
      t(`${unknown.length} ${unknown.length === 1 ? "abbreviation is" : "abbreviations are"} never explained`, `${unknown.length} chữ viết tắt chưa thấy giải thích`),
      t("Write it in full the first time with the short form in brackets. Ignore this if it is a name.", "Viết đầy đủ ở lần đầu, kèm chữ tắt trong ngoặc, và thêm vào danh mục chữ viết tắt. Nếu là tên riêng thì bỏ qua."),
      unknown.map(([w, [p]]) => spot(p, `${w}: ${p.text}`)),
    ),
  ];
}

const VERB = "(?:xin|đã|sẽ|chọn|nhận thấy|tiến hành|thực hiện|nghiên cứu|đề xuất|sử dụng|khảo sát|phân tích)";
const SELF: [string, RegExp][] = [
  ["em", new RegExp(String.raw`(?<![\p{L}\p{M}])(?<!(?:trẻ|anh|chị|chúng|các) )em ${VERB}(?![\p{L}\p{M}])`, "iu")],
  ["tôi", new RegExp(String.raw`(?<![\p{L}\p{M}])(?<!chúng )tôi ${VERB}(?![\p{L}\p{M}])`, "iu")],
  ["chúng tôi", new RegExp(String.raw`(?<![\p{L}\p{M}])chúng tôi ${VERB}(?![\p{L}\p{M}])`, "iu")],
  ["chúng em", new RegExp(String.raw`(?<![\p{L}\p{M}])chúng em ${VERB}(?![\p{L}\p{M}])`, "iu")],
];
const THANKS = /cảm ơn|cám ơn|cam đoan|cam kết/iu;

// Hai kiểu viết lẫn trong cùng một bài: cách xưng, và dấu thập phân
function mixed(body: Para[], c: Ctx): Finding[] {
  const { t, spot } = c;
  const out: Finding[] = [];
  let thanks = false;
  const own = body.filter((p) => {
    if (p.heading || (p.text.length < 80 && /^(?:lời|mở đầu|chương|tóm tắt)/iu.test(p.text.trim()))) thanks = THANKS.test(p.text);
    // Câu trích lời người khác thì có cách xưng riêng
    return !thanks && !THANKS.test(p.text) && !/[“"]/.test(p.text);
  });
  const ways = SELF.flatMap(([name, re]) => {
    const first = own.find((p) => re.test(p.text));
    return first ? [{ name, p: first, at: first.text.search(re) }] : [];
  });
  if (ways.length > 1) {
    out.push(
      make("self", "caution", t(`The document refers to its author in ${ways.length} ways: ${ways.map((w) => w.name).join(", ")}`, `Bài đang xưng ${ways.length} kiểu: ${ways.map((w) => w.name).join(", ")}`), t("Choose one for the whole document.", "Chọn một cách xưng cho cả bài. Hỏi giảng viên hướng dẫn nếu khoa có quy định riêng."), ways.map(({ p, at }) => spot(p, `…${p.text.slice(Math.max(0, at - 20), at + 70)}`))),
    );
  }
  const percent = (sign: string) => body.flatMap((p) => Array.from(p.text.matchAll(new RegExp(String.raw`(?<![\d.,])\d+[${sign}]\d+(?=\s?%)`, "g")), (m) => ({ p, at: m.index })));
  const dot = percent(".");
  const comma = percent(",");
  if (dot.length && comma.length) {
    const few = dot.length <= comma.length ? dot : comma;
    out.push(
      make("decimal", "caution", t("Decimals use a comma in some places and a point in others", "Số lẻ lúc viết dấu phẩy, lúc viết dấu chấm"), t("Choose one. English uses a point: 12.5%.", "Chọn một kiểu cho cả bài. Văn bản tiếng Việt thường dùng dấu phẩy: 12,5%. Phần Abstract tiếng Anh thì dùng dấu chấm là đúng."), few.map(({ p, at }) => spot(p, `…${p.text.slice(Math.max(0, at - 40), at + 40)}`))),
    );
  }
  return out;
}

// ---------- Chỉ dành cho bài viết bằng tiếng Anh ----------

const CONTRACTION = /(?<![\p{L}’'])(?:(?:do|does|did|is|are|was|were|ca|wo|could|should|would|have|has|had)n['’]t|(?:it|that|there|let|what|he|she)['’]s|(?:I|we|you|they)['’](?:m|re|ve|ll|d))(?!\p{L})/giu;
// Xét theo âm đầu: "a university", "an hour" là đúng. Chỉ nhìn chữ thường, vì chữ viết tắt đọc theo từng chữ cái
const A_VOWEL = /(?<![\p{L}-])[Aa] (?!(?:one|once|eu|ewe)\p{Ll}*)(?=[aeio]\p{Ll}{2})/gu;
const AN_CONSONANT = /(?<![\p{L}-])[Aa]n (?=[bcdfgjklmnpqrstvwyz][aeiou]\p{Ll}|univers|unique|unit|useful|user|european)/gu;
const NO_PLURAL = /(?<!\p{L})(?:informations|equipments|knowledges|advices|softwares|feedbacks|homeworks|(?:many|some|several|previous|recent|past|other|these|those) (?:researches|evidences))(?!\p{L})/giu;
// Mỗi câu chỉ cần một từ nối; tiếng Việt thì dùng cả cặp "tuy... nhưng", "vì... nên"
const TWO_LINKS = /(?:^|(?<=[.!?] ))(?:(?:Although|Though|Even though)[^.;:?!]{5,160}, but|(?:Because|Since)[^.;:?!]{5,160}, so(?! that| far| as)) /gu;
// Anh và Mỹ. Xét từng nhóm riêng, vì có kiểu viết Anh vẫn dùng "organize" cùng với "colour". Bỏ chữ viết hoa vì có thể là tên riêng
const SPELLING: [RegExp, RegExp][] = [
  [/(?<!\p{L})(?:colour|behaviour|favour|labour|neighbour|honour)\p{Ll}*|(?<!\p{L})(?:centre|theatre)s?(?!\p{L})/gu, /(?<!\p{L})(?:color|behavior|favor|labor|neighbor|honor)(?!ar)\p{Ll}*|(?<!\p{L})(?:center|theater)s?(?!\p{L})/gu],
  [/(?<!\p{L})(?:organ|recogn|real|util|emphas|summar|general|maxim|minim|optim|standard|special|categor|priorit)is(?:e[ds]?|ing|ations?)(?!\p{L})/gu, /(?<!\p{L})(?:organ|recogn|real|util|emphas|summar|general|maxim|minim|optim|standard|special|categor|priorit)iz(?:e[ds]?|ing|ations?)(?!\p{L})/gu],
  [/(?<!\p{L})analys(?:ed?|ing)(?!\p{L})/gu, /(?<!\p{L})analyz(?:e[ds]?|ing)(?!\p{L})/gu],
];

function englishOnly(body: Para[], { t, spot }: Ctx): Finding[] {
  const out: Finding[] = [];
  // Câu trích lời người khác thì giữ nguyên, không soát
  const own = body.filter((p) => !p.inTable && !/[“"]/.test(p.text));
  const scan = (re: RegExp) => own.flatMap((p) => Array.from(p.text.matchAll(re), (m) => ({ word: m[0].trim(), at: spot(p, (m.index > 35 ? "…" : "") + p.text.slice(Math.max(0, m.index - 35), m.index + 60)) })));
  const add = (id: string, hits: { at: Spot }[], title: string, detail: string) => {
    if (hits.length) out.push(make(id, "caution", title, detail, hits.map((h) => h.at)));
  };
  const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const articles = [...scan(A_VOWEL), ...scan(AN_CONSONANT)];
  add("articles", articles, t(`“a” and “an” look swapped in ${some(articles.length, "place", "places")}`, `${articles.length} chỗ có vẻ nhầm “a” với “an”`),
    t("Go by sound, not spelling: an hour, a university.", "Xét theo âm đọc chứ không theo mặt chữ: an hour, a university."));
  const plural = scan(NO_PLURAL);
  add("uncountable", plural, t(`${some(plural.length, "noun does", "nouns do")} not take -s here`, `${plural.length} danh từ không đếm được lại thêm -s`),
    t("Write “information”, “previous research”, “pieces of equipment”.", "Viết “information”, “previous research”, “pieces of equipment”."));
  const links = scan(TWO_LINKS);
  add("links", links, t(`${some(links.length, "sentence uses", "sentences use")} two linking words`, `${links.length} câu dùng hai từ nối`),
    t("Keep one: “Although X, Y” or “X, but Y”.", "Tiếng Việt viết “tuy… nhưng”, “vì… nên”, còn tiếng Anh chỉ giữ một: “Although X, Y” hoặc “X, but Y”."));
  const short = scan(CONTRACTION);
  add("contractions", short, t(some(short.length, "contraction", "contractions"), `${short.length} chỗ viết tắt kiểu nói (don’t, it’s)`),
    t("Academic writing usually spells them out: do not, it is.", "Văn học thuật thường viết đủ: do not, it is."));
  for (const [uk, us] of SPELLING) {
    const a = scan(uk);
    const b = scan(us);
    if (!a.length || !b.length) continue;
    const few = a.length <= b.length ? a : b;
    out.push(make(`spelling-${uk.source.length}`, "caution", t(`British and American spelling are mixed: ${a[0].word}, ${b[0].word}`, `Lẫn chính tả Anh và Mỹ: ${a[0].word}, ${b[0].word}`),
      t("Choose one for the whole document. Leave titles and names as they are.", "Chọn một kiểu cho cả bài. Tên riêng và tên tài liệu thì giữ nguyên."), few.map((h) => h.at)));
  }
  return out;
}

// ---------- Con số ở tóm tắt và kết luận ----------

const SUMMARY = /^[\s\d.IVX]*(?:(?:chương|chapter)\s+\S+[\s:–—-]*)?(?:tóm tắt|abstract|kết luận|conclusions?(?!\p{L}))(?!\s*(?:chương|của chương|(?:of|to) (?:the |this )?chapter))/iu;
// Số lẻ hoặc phần trăm; bỏ ngày tháng và số mục kiểu 2.1.3
const FIGURE = /(?<![\d.,/])(?:\d+[.,]\d+|\d+(?=\s?%))(?![\d/]|[.,]\d)/g;
const plainNumber = (s: string) => s.replace(",", ".").replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");

function splitSummary(paras: Para[], title: RegExp): { summary: Para[]; rest: Para[] } {
  const summary: Para[] = [];
  const rest: Para[] = [];
  let level: number | null = null;
  for (const p of paras) {
    if (p.toc) continue;
    if (p.heading && level !== null && p.heading <= level) level = null;
    if (p.heading && title.test(p.text) && level === null) level = p.heading;
    (level === null ? rest : summary).push(p);
  }
  return { summary, rest };
}

const ENDING = /^[\s\d.IVX]*(?:(?:chương|chapter)\s+\S+[\s:–—-]*)?(?:kết luận|conclusions?(?!\p{L}))(?!\s*(?:chương|của chương|(?:of|to) (?:the |this )?chapter))/iu;

function limits(paras: Para[], c: Ctx): Finding[] {
  const { t } = c;
  const { summary } = splitSummary(paras, ENDING);
  if (summary.map((p) => p.text).join(" ").length < 300) return [];
  if (summary.some((p) => /hạn chế|giới hạn|hướng (?:nghiên cứu|phát triển)|nghiên cứu (?:tiếp theo|trong tương lai)|limitation|limits of|(?:future|further) (?:research|stud|work)/iu.test(p.text))) return [];
  return [
    // Bài luận ngắn bằng tiếng Anh thường không cần phần này
    make("limits", c.locale === "en" ? "info" : "caution", t("The conclusion does not mention any limitation", "Kết luận chưa nói tới hạn chế của bài"), t("In a thesis or report, add a few sentences on what you could not do and what comes next. A short essay does not need this.", "Thêm vài câu về điều bài chưa làm được và hướng làm tiếp. Hội đồng hay hỏi câu này, viết sẵn thì bạn trả lời dễ hơn.")),
  ];
}

function numbers(paras: Para[], c: Ctx): Finding[] {
  const { t, spot } = c;
  const { summary, rest } = splitSummary(paras, SUMMARY);
  if (!summary.length || !rest.length) return [];
  const known = new Set(rest.flatMap((p) => Array.from(p.text.matchAll(/\d+(?:[.,]\d+)?/g), (m) => plainNumber(m[0]))));
  const all = summary.flatMap((p) => Array.from(p.text.matchAll(FIGURE), (m) => ({ p, at: m.index, value: m[0] })));
  if (!all.length) return [];
  const lost = all.filter((x) => !known.has(plainNumber(x.value)));
  if (!lost.length) return [make("figures", "good", t("Every number in the abstract and conclusion appears in the main text", "Số ở tóm tắt và kết luận đều có trong các chương"), t(`Compared ${all.length} numbers.`, `Đã so ${all.length} con số.`))];
  return [
    make(
      "figures",
      "red",
      t(`${lost.length} ${lost.length === 1 ? "number" : "numbers"} in the abstract or conclusion not found in the main text`, `${lost.length} con số ở tóm tắt hoặc kết luận không thấy trong các chương`),
      t("You may have rounded it, or changed a table and forgotten this part. Numbers inside pictures cannot be read.", "Có thể bạn đã làm tròn, hoặc sửa bảng mà quên sửa phần này. Xem lại vì đây là chỗ dễ bị hỏi nhất. Số nằm trong ảnh thì trang không đọc được."),
      lost.map(({ p, at, value }) => spot(p, `${value}: …${p.text.slice(Math.max(0, at - 40), at + 50)}`)),
    ),
  ];
}
