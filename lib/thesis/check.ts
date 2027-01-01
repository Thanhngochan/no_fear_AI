// Soát một luận văn đã đọc từ file Word: trình bày, bảng hình, câu chữ, con số.
// Chỉ có hàm thuần. Nguyên tắc: thà bỏ sót còn hơn báo nhầm, và chỗ nào đoán thì nói rõ là nên xem lại.
import { LIST_HEADING } from "../paper-check/citations";
import type { Doc, Para } from "./docx";
import type { Rule } from "./rules";

export type Level = "red" | "caution" | "good" | "info";
// near: đề mục gần nhất phía trên, vì file Word không ghi số trang
export type Spot = { text: string; near: string };
export type Finding = { id: string; level: Level; title: string; detail: string; spots: Spot[]; count: number };
export type Group = { name: string; findings: Finding[] };

const MAX_SPOTS = 4;
const num = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
const clip = (s: string, n = 110) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s\S*$/, "")}…` : t;
};
const LETTER = /[\p{L}\d]/u;

export function checkThesis(doc: Doc, rule: Rule): Group[] {
  const near = headingsAbove(doc.paras);
  const spot = (p: Para, text = p.text): Spot => ({ text: clip(text), near: near.get(p) ?? "" });
  return [
    { name: "Trình bày", findings: layout(doc, rule, spot) },
    { name: "Đề mục, bảng và hình", findings: [...headings(doc.paras, spot), ...contents(doc.paras, spot), ...captions(doc.paras, spot)] },
    { name: "Câu chữ", findings: wording(doc, spot) },
    { name: "Tóm tắt và kết luận", findings: [...numbers(doc.paras, spot), ...limits(doc.paras)] },
  ];
}

type ToSpot = (p: Para, text?: string) => Spot;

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

function layout(doc: Doc, rule: Rule, spot: ToSpot): Finding[] {
  const out: Finding[] = [];
  const prose = doc.paras.filter(isProse);
  if (!prose.length) return [make("prose", "info", "Không thấy đoạn văn nào để soát", "File này hầu như chỉ có bảng, hình hoặc chữ trong khung.")];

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
      what: "Phông chữ",
      parts: fonts,
      ok: rule.font ? (v) => same(v, rule.font) : null,
      wanted: rule.font,
      show: (v) => v,
      fix: "Trong Word, bôi đen đoạn đó rồi chọn lại phông. Nếu chỉ vài chữ bị lệch, thường là do dán từ nơi khác vào.",
      spot,
    }),
  );

  const sizes = tally(prose, (p) => p.runs.map((r) => ({ value: r.size, weight: letters(r.text), text: r.text })));
  const { sizeFrom, sizeTo } = rule;
  const low = sizeFrom ?? sizeTo;
  const high = sizeTo ?? sizeFrom;
  out.push(
    compare({
      id: "size",
      what: "Cỡ chữ phần nội dung",
      parts: sizes,
      ok: low !== null && high !== null ? (v) => v >= low && v <= high : null,
      wanted: low === high ? num(low ?? 0) : `${num(low ?? 0)} đến ${num(high ?? 0)}`,
      show: num,
      fix: "Sửa cỡ chữ ở kiểu Normal để cả bài đổi theo, thay vì sửa từng đoạn.",
      spot,
    }),
  );

  const lines = tally(prose, (p) => [
    { value: "times" in p.line ? `${num(p.line.times)} dòng` : `cố định ${num(p.line.points)} pt`, weight: 1, text: p.text },
  ]);
  const target = rule.line;
  out.push(
    compare({
      id: "line",
      what: "Giãn dòng",
      parts: lines,
      ok:
        target === null
          ? null
          : (v) => v.endsWith("dòng") && Math.abs(Number(v.replace(" dòng", "").replace(",", ".")) - target) <= 0.02,
      wanted: `${num(target ?? 0)} dòng`,
      show: (v) => v,
      fix: "Bôi đen đoạn, vào Paragraph, Line spacing, chọn Multiple rồi gõ số.",
      spot,
    }),
  );

  out.push(...margins(doc, rule, prose));

  if (doc.pages) {
    out.push(make("pages", "info", `Word đếm ${doc.pages} trang`, "Con số này tính cả bìa, mục lục và phụ lục. Nhiều khoa giới hạn số trang của riêng phần nội dung, nên bạn xem khoa mình cho bao nhiêu."));
  }

  const ragged = prose.filter((p) => p.align !== "both" && p.align !== "distribute");
  if (ragged.length && ragged.length < prose.length * 0.5) {
    out.push(
      make("align", "caution", `${ragged.length} đoạn chưa căn đều hai bên`, "Phần lớn bài đang căn đều, nên các đoạn này trông lệch hẳn. Bôi đen rồi nhấn Ctrl+J.", ragged.map((p) => spot(p))),
    );
  }

  if (doc.tracked || doc.comments) {
    const what = [doc.tracked ? "dấu vết sửa bài (Track Changes)" : "", doc.comments ? `${doc.comments} bình luận` : ""].filter(Boolean).join(" và ");
    out.push(make("tracked", "red", `File còn ${what}`, "Vào thẻ Review, chấp nhận hoặc bỏ hết các thay đổi và xoá bình luận trước khi nộp hay in."));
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
  spot: ToSpot;
}): Finding {
  const total = x.parts.reduce((n, p) => n + p.weight, 0);
  const by = new Map<V, number>();
  for (const p of x.parts) by.set(p.value, (by.get(p.value) ?? 0) + p.weight);
  const ranked = [...by].sort((a, b) => b[1] - a[1]);
  const share = (n: number) => (n / total > 0.99 ? "hơn 99%" : n / total < 0.01 ? "dưới 1%" : `${Math.round((n / total) * 100)}%`);
  const main = ranked[0][0];
  // Chưa nhập quy định: chỉ xem cả bài có thống nhất không, so với kiểu dùng nhiều nhất
  const ok = x.ok ?? ((v: V) => v === main);
  const wrong = x.parts.filter((p) => !ok(p.value));
  const off = ranked.filter(([v]) => !ok(v));
  if (!wrong.length) {
    return make(x.id, x.ok ? "good" : "info", `${x.what}: ${x.show(main)}`, x.ok ? "Đúng quy định bạn nhập, từ đầu đến cuối." : "Cả bài thống nhất. Bạn so lại với quy định của khoa nhé.");
  }
  const list = off.slice(0, 3).map(([v, n]) => `${x.show(v)} (${share(n)})`).join(", ");
  // Mỗi đoạn chỉ nêu một lần
  const seen = new Set<Para>();
  const spots = wrong.filter((p) => !seen.has(p.para) && seen.add(p.para)).map((p) => x.spot(p.para, letters(p.text) >= 12 ? p.text : p.para.text));
  return x.ok
    ? make(x.id, "red", `${x.what}: có chỗ không phải ${x.wanted}`, `Đang thấy ${list}. ${x.fix}`, spots)
    : make(x.id, "caution", `${x.what} chưa thống nhất`, `Phần lớn là ${x.show(main)}, nhưng còn ${list}. ${x.fix}`, spots);
}

function margins(doc: Doc, rule: Rule, prose: Para[]): Finding[] {
  const used = [...new Set(prose.map((p) => p.section))].flatMap((i) => doc.sections[i] ?? []);
  // Trang xoay ngang thì bốn lề đổi chỗ cho nhau, không so được
  const upright = used.filter((s) => s.width && s.width <= s.height);
  if (!upright.length) return [];
  const out: Finding[] = [];
  if (upright.some((s) => Math.abs(s.width - 21) > 0.15 || Math.abs(s.height - 29.7) > 0.15)) {
    out.push(make("paper", "red", "Khổ giấy chưa phải A4", "Vào Layout, Size, chọn A4, và chọn áp dụng cho cả tài liệu (Whole document)."));
  }
  const sides = [
    ["trên", "top"],
    ["dưới", "bottom"],
    ["trái", "left"],
    ["phải", "right"],
  ] as const;
  const describe = (s: (typeof upright)[number]) => sides.map(([name, key]) => `${name} ${num(s[key])}`).join(", ");
  const wrong = sides.filter(([, key]) => rule[key] !== null && upright.some((s) => Math.abs(s[key] - rule[key]!) > 0.06));
  const kinds = [...new Set(upright.map(describe))];
  const now = kinds.slice(0, 3).join("; hoặc ");
  const asked = sides.some(([, key]) => rule[key] !== null);
  if (wrong.length) {
    const want = wrong.map(([name, key]) => `${name} ${num(rule[key]!)}`).join(", ");
    out.push(make("margins", "red", `Lề cần sửa: ${want} cm`, `File đang đặt lề ${now} cm. Vào Layout, Margins, Custom Margins, rồi chọn áp dụng cho cả tài liệu.`));
  } else if (!asked && kinds.length > 1) {
    out.push(make("margins", "caution", "Lề không giống nhau giữa các phần", `Đang có: ${now} cm.`));
  } else {
    out.push(make("margins", asked ? "good" : "info", `Lề: ${now} cm`, asked ? "Đúng quy định bạn nhập." : "Bạn so lại với quy định của khoa nhé."));
  }
  return out;
}

// ---------- Đề mục ----------

const HAND = /^\s*(\d{1,2}(?:\.\d{1,2}){1,4})\.?\s+(?=\p{Lu})/u;
const TOC_LINE = /(?:\t|\.{3,}|…)\s*\d+\s*$/;
const handNumber = (p: Para) => (!p.toc && !p.inTable && p.text.length < 160 && !TOC_LINE.test(p.text) ? p.text.match(HAND)?.[1] : undefined);

function headings(paras: Para[], spot: ToSpot): Finding[] {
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
        `${plain.length} đề mục chưa dùng kiểu Heading`,
        "Mục lục tự động sẽ bỏ sót các đề mục này, nên dễ lệch với bài. Chọn Heading 2 hoặc Heading 3 cho chúng, rồi cập nhật mục lục.",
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
      if (n !== expected && !(n === 0 && !g)) jumps.push(spot(p, `${clip(p.text, 80)} (chờ số ${parent}.${expected})`));
      groups.set(parent, { last: n, count: (g?.count ?? 0) + 1, p: g?.p ?? p });
    }
    if (jumps.length) {
      out.push(make("order", "red", `${jumps.length} đề mục đánh số nhảy hoặc trùng`, "Xem lại số thứ tự ở các mục này, và cả mục lục.", jumps));
    }
    const lonely = [...groups.values()].filter((g) => g.count === 1);
    if (lonely.length && !jumps.length) {
      out.push(
        make(
          "lonely",
          "info",
          `${lonely.length} nhóm chỉ có một mục con`,
          "Nhiều trường yêu cầu mỗi nhóm có ít nhất hai mục con: có 2.1.1 thì phải có 2.1.2. Nếu khoa bạn cũng vậy thì gộp lại, hoặc tách thêm.",
          lonely.map((g) => spot(g.p)),
        ),
      );
    }
  }
  const dotted = paras.filter((p) => p.heading && !p.toc && /[\p{L}\d)]\.\s*$/u.test(p.text));
  if (dotted.length) out.push(make("heading-dot", "info", `${dotted.length} đề mục có dấu chấm ở cuối`, "Đề mục thường không có dấu chấm cuối dòng.", dotted.map((p) => spot(p))));
  if (!out.length && typed.length) out.push(make("headings", "good", "Đề mục đánh số liền nhau", `Đã xem ${typed.length} đề mục.`));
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

function contents(paras: Para[], spot: ToSpot): Finding[] {
  const entries = paras.filter((p) => p.toc && PAGE_AT_END.test(p.text));
  if (entries.length < 3) return [];
  const real = new Set(paras.filter((p) => !p.toc && p.text.length < 300).map((p) => titleOf(p.text)));
  const listed = new Set(entries.map((p) => titleOf(p.text.replace(PAGE_AT_END, ""))));
  const gone = entries.filter((p) => !real.has(titleOf(p.text.replace(PAGE_AT_END, ""))));
  // Mục lục có thể chỉ lấy tới cấp 2, nên chỉ xét những cấp mà phần lớn đề mục đã có trong đó
  const missing: Para[] = [];
  for (let level = 1; level <= 4; level++) {
    const own = paras.filter((p) => p.heading === level && !p.toc && titleOf(p.text) && !/^(?:mục lục|contents)$/.test(titleOf(p.text)));
    const out = own.filter((p) => !listed.has(titleOf(p.text)));
    if (out.length < own.length / 2) missing.push(...out);
  }
  if (!gone.length && !missing.length) return [make("toc", "good", "Mục lục khớp với đề mục trong bài", "Số trang thì bạn vẫn nên cập nhật lại lần cuối trước khi in.")];
  return [
    make(
      "toc",
      "red",
      "Mục lục chưa khớp với bài",
      `${[gone.length ? `${gone.length} dòng trong mục lục không còn trong bài` : "", missing.length ? `${missing.length} đề mục chưa có trong mục lục` : ""].filter(Boolean).join(", ")}. Bấm chuột phải vào mục lục, chọn Update Field, rồi Update entire table.`,
      [...gone.map((p) => ({ text: `Trong mục lục: ${clip(p.text.replace(PAGE_AT_END, ""))}`, near: "" })), ...missing.map((p) => spot(p))],
    ),
  ];
}

// ---------- Bảng và hình ----------

const KIND = String.raw`(Bảng|Hình|Biểu đồ|Sơ đồ|Đồ thị)`;
const CAPTION = new RegExp(String.raw`^\s*${KIND}\s*(\d+(?:[.\-–]\d+)*)\s*(.*)$`, "iu");

function readCaption(p: Para): { kind: string; number: string } | null {
  if (p.toc || p.heading || p.text.length > 260 || TOC_LINE.test(p.text)) return null;
  const m = p.text.match(CAPTION);
  if (!m) return null;
  // "Bảng 2.1 cho thấy..." là câu văn; "Bảng 2.1. Cơ cấu..." hay "Bảng 2.1 Cơ cấu..." là tên bảng
  if (!p.captionStyle && !/^(?:[.:–—-]|\p{Lu}|$)/u.test(m[3])) return null;
  return { kind: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), number: m[2].replace(/[-–]/g, ".") };
}

function captions(paras: Para[], spot: ToSpot): Finding[] {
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
    if (n !== expected) jumps.push(spot(p, `${clip(p.text, 80)} (chờ số ${key}${expected})`));
    last.set(key, n);
  }
  if (jumps.length) out.push(make("caption-order", "red", `${jumps.length} bảng hoặc hình đánh số nhảy hoặc trùng`, "Sửa số, rồi cập nhật danh mục bảng, danh mục hình.", jumps));

  const rest = paras.filter((p) => !p.toc && !found.some((f) => f.p === p));
  const text = rest.map((p) => p.text).join("\n").toLowerCase();
  const silent = found.filter(({ kind, number }) => {
    const n = number.replace(/\./g, String.raw`\s?[.\-–]\s?`);
    // "Bảng 2.1 và 2.2", "hình 3.1, 3.2": số đứng sau cũng được tính
    return !new RegExp(String.raw`${kind.toLowerCase()}[^\n]{0,40}?(?<![\d.])${n}(?!\d|[.\-–]\d)`, "u").test(text);
  });
  if (silent.length) {
    out.push(
      make(
        "caption-silent",
        "caution",
        `${silent.length} bảng hoặc hình không được nhắc tới trong bài`,
        "Thêm một câu dẫn, ví dụ “Bảng 2.1 cho thấy…”, rồi nói bảng đó chứng minh điều gì. Đây cũng là chỗ hội đồng hay hỏi.",
        silent.map(({ p }) => spot(p)),
      ),
    );
  }

  const filled = (p: Para) => p.text.trim() !== "" || p.drawing;
  const misplaced = found.filter(({ kind, p, i }) => {
    if (p.inTable || p.drawing) return false;
    const before = paras.slice(Math.max(0, i - 3), i).reverse().find(filled);
    const after = paras.slice(i + 1, i + 4).find(filled);
    return kind === "Bảng" ? Boolean(before?.inTable && !after?.inTable) : Boolean(after?.drawing && !before?.drawing);
  });
  if (misplaced.length) {
    out.push(
      make("caption-place", "caution", `${misplaced.length} tên bảng hoặc tên hình có vẻ đặt sai phía`, "Thường thì tên bảng nằm trên bảng, tên hình nằm dưới hình. Bạn xem khoa mình có vậy không.", misplaced.map(({ p }) => spot(p))),
    );
  }
  if (!out.length) out.push(make("captions", "good", "Bảng và hình đánh số liền nhau, đều được nhắc tới", `Đã xem ${found.length} bảng và hình.`));
  return out;
}

// ---------- Câu chữ ----------

// Chỉ những từ không bao giờ viết đôi; từ láy như "luôn luôn", "dần dần" thì để yên
const DOUBLED = /(?<![\p{L}\p{M}])(của|là|và|các|những|được|trong|cho|với|này|một|để|từ|theo|bị|tại|về|nhưng|hoặc|cũng)\s+\1(?![\p{L}\p{M}])/giu;
const LONG = 80;

function wording({ paras }: Doc, spot: ToSpot): Finding[] {
  const out: Finding[] = [];
  const list = paras.findLastIndex((p) => !p.toc && LIST_HEADING.test(p.text.trim()));
  // Danh mục tài liệu tham khảo có dấu câu và chữ viết tắt riêng, không soát ở đây
  const body = (list < 0 ? paras : paras.slice(0, list)).filter((p) => !p.toc && p.text.trim());
  const around = (p: Para, at: number) => spot(p, (at > 35 ? "…" : "") + p.text.slice(Math.max(0, at - 35), at + 60));
  const scan = (re: RegExp, from = body) => from.flatMap((p) => Array.from(p.text.matchAll(re), (m) => around(p, m.index)));

  const broken = scan(/Error! (?:Reference source not found|Bookmark not defined|No text of specified style)[^\n]{0,20}/gi, paras);
  if (broken.length) out.push(make("broken", "red", `${broken.length} chỗ hiện dòng báo lỗi của Word`, "Tham chiếu tới bảng, hình hoặc mục đã bị mất. Chèn lại bằng References, Cross-reference, hoặc gõ thẳng số đúng.", broken));

  // Dấu tiếng Việt bị tách rời khỏi chữ: nhìn gần giống nhưng dễ vỡ chữ khi in
  const split = scan(/\p{L}[\u0300-\u0303\u0306\u0309\u031b\u0323]+/gu);
  if (split.length) {
    const where = [...new Map(split.map((s) => [s.text, s])).values()];
    out.push(make("accents", "caution", "Có chữ tiếng Việt bị tách dấu (Unicode tổ hợp)", "Thường do dán từ PDF hay từ máy Mac. Chữ dễ bị lệch dấu khi in hoặc khi mở trên máy khác. Gõ lại các chữ này.", where));
  }

  const doubled = scan(DOUBLED);
  if (doubled.length) out.push(make("doubled", "caution", `${doubled.length} chỗ lặp từ`, "Xoá bớt một từ.", doubled));

  const spaceBefore = scan(/(?<=[\p{L}\d)”"])[ \u00a0]+[,;:!?.](?=\s|$)/gu);
  const noSpace = scan(/(?<=\p{Ll})[,;](?=\p{L})/gu);
  const spacing = [...spaceBefore, ...noSpace];
  if (spacing.length) out.push(make("punctuation", "caution", `${spacing.length} chỗ sai dấu cách quanh dấu câu`, "Dấu phẩy, dấu chấm viết liền chữ trước, cách chữ sau một dấu cách.", spacing));

  const double = scan(/(?<=\S) {2,}(?=\S)/g, body.filter((p) => isProse(p)));
  if (double.length) out.push(make("spaces", "caution", `${double.length} chỗ thừa dấu cách`, "Trong Word nhấn Ctrl+H, tìm hai dấu cách, thay bằng một, lặp lại tới khi còn 0.", double));

  const long = body.filter(isProse).flatMap((p) =>
    p.text
      .split(/(?<=[.!?…;:])\s+(?=[\p{Lu}“"(\d•+-])/u)
      .map((s) => ({ s, n: s.split(/\s+/).filter((w) => LETTER.test(w)).length }))
      .filter(({ n }) => n > LONG)
      .map(({ s }) => spot(p, s)),
  );
  if (long.length) out.push(make("long", "info", `${long.length} câu dài hơn ${LONG} tiếng`, "Câu quá dài khó đọc và khó bảo vệ. Thử tách thành một câu nêu ý, một câu nêu bằng chứng.", long));

  out.push(...abbreviations(body, paras, spot), ...mixed(body, spot));

  if (!out.length) out.push(make("wording", "good", "Không thấy lỗi gõ nào trong những loại trang này biết tìm", "Trang chưa soát chính tả từng từ, nên bạn vẫn cần đọc lại một lượt."));
  return out;
}

const SHORT = /(?<![\p{L}\d.-])[A-ZĐ]{2,6}(?![\p{L}\d])/gu;
const WELL_KNOWN = new Set("GDP USD VND EUR HCM TP UBND THPT THCS ĐH PGS GS TS ThS CNTT WTO WHO UNESCO ASEAN FDI SPSS AI PDF USB OK NXB ISO".split(" "));

// Chữ viết tắt dùng từ hai lần mà không thấy chỗ giải thích: "(ABC)", "ABC (...)", "ABC: ..." hay một ô trong bảng chữ viết tắt
function abbreviations(body: Para[], paras: Para[], spot: ToSpot): Finding[] {
  const uses = new Map<string, Para[]>();
  for (const p of body.filter(isProse)) {
    if (p.text === p.text.toUpperCase()) continue;
    for (const [word] of p.text.matchAll(SHORT)) {
      if (!WELL_KNOWN.has(word) && !/^[IVXLC]+$/.test(word)) uses.set(word, [...(uses.get(word) ?? []), p]);
    }
  }
  const texts = paras.filter((p) => !p.toc).map((p) => p.text.trim());
  const explained = (w: string) => {
    const re = new RegExp(String.raw`\((?:[^()]{0,80}[\s,;:–-])?${w}(?![\p{L}\d])|(?<![\p{L}\d])${w}(?:\s*\(\s*\p{L}|\s*[:=–\t]\s*\p{L}|\s+là viết tắt)`, "u");
    return texts.some((t) => t === w || re.test(t));
  };
  const unknown = [...uses].filter(([w, at]) => at.length >= 2 && !explained(w));
  if (!unknown.length) return [];
  return [
    make(
      "abbreviations",
      "caution",
      `${unknown.length} chữ viết tắt chưa thấy giải thích`,
      "Viết đầy đủ ở lần đầu, kèm chữ tắt trong ngoặc, và thêm vào danh mục chữ viết tắt. Nếu là tên riêng thì bỏ qua.",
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
function mixed(body: Para[], spot: ToSpot): Finding[] {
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
      make("self", "caution", `Bài đang xưng ${ways.length} kiểu: ${ways.map((w) => w.name).join(", ")}`, "Chọn một cách xưng cho cả bài. Hỏi giảng viên hướng dẫn nếu khoa có quy định riêng.", ways.map(({ p, at }) => spot(p, `…${p.text.slice(Math.max(0, at - 20), at + 70)}`))),
    );
  }
  const percent = (sign: string) => body.flatMap((p) => Array.from(p.text.matchAll(new RegExp(String.raw`(?<![\d.,])\d+[${sign}]\d+(?=\s?%)`, "g")), (m) => ({ p, at: m.index })));
  const dot = percent(".");
  const comma = percent(",");
  if (dot.length && comma.length) {
    const few = dot.length <= comma.length ? dot : comma;
    out.push(
      make("decimal", "caution", "Số lẻ lúc viết dấu phẩy, lúc viết dấu chấm", "Chọn một kiểu cho cả bài. Văn bản tiếng Việt thường dùng dấu phẩy: 12,5%. Phần Abstract tiếng Anh thì dùng dấu chấm là đúng.", few.map(({ p, at }) => spot(p, `…${p.text.slice(Math.max(0, at - 40), at + 40)}`))),
    );
  }
  return out;
}

// ---------- Con số ở tóm tắt và kết luận ----------

const SUMMARY = /^[\s\d.IVX]*(?:chương\s+\S+\s*)?(?:tóm tắt|abstract|kết luận)(?!\s*(?:chương|của chương))/iu;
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

const ENDING = /^[\s\d.IVX]*(?:chương\s+\S+\s*)?kết luận(?!\s*(?:chương|của chương))/iu;

function limits(paras: Para[]): Finding[] {
  const { summary } = splitSummary(paras, ENDING);
  if (summary.map((p) => p.text).join(" ").length < 300) return [];
  if (summary.some((p) => /hạn chế|giới hạn|hướng (?:nghiên cứu|phát triển)|nghiên cứu (?:tiếp theo|trong tương lai)/iu.test(p.text))) return [];
  return [
    make("limits", "caution", "Kết luận chưa nói tới hạn chế của bài", "Thêm vài câu về điều bài chưa làm được và hướng làm tiếp. Hội đồng hay hỏi câu này, viết sẵn thì bạn trả lời dễ hơn."),
  ];
}

function numbers(paras: Para[], spot: ToSpot): Finding[] {
  const { summary, rest } = splitSummary(paras, SUMMARY);
  if (!summary.length || !rest.length) return [];
  const known = new Set(rest.flatMap((p) => Array.from(p.text.matchAll(/\d+(?:[.,]\d+)?/g), (m) => plainNumber(m[0]))));
  const all = summary.flatMap((p) => Array.from(p.text.matchAll(FIGURE), (m) => ({ p, at: m.index, value: m[0] })));
  if (!all.length) return [];
  const lost = all.filter((x) => !known.has(plainNumber(x.value)));
  if (!lost.length) return [make("figures", "good", "Số ở tóm tắt và kết luận đều có trong các chương", `Đã so ${all.length} con số.`)];
  return [
    make(
      "figures",
      "red",
      `${lost.length} con số ở tóm tắt hoặc kết luận không thấy trong các chương`,
      "Có thể bạn đã làm tròn, hoặc sửa bảng mà quên sửa phần này. Xem lại vì đây là chỗ dễ bị hỏi nhất. Số nằm trong ảnh thì trang không đọc được.",
      lost.map(({ p, at, value }) => spot(p, `${value}: …${p.text.slice(Math.max(0, at - 40), at + 50)}`)),
    ),
  ];
}
