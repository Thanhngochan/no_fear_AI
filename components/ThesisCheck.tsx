"use client";
// Soát file Word của luận văn. File được đọc ngay trong trình duyệt: không có <form>, không gọi fetch hay server action nào.
// Chỉ khi người dùng bấm "Tra cứu các nguồn này" thì danh mục tài liệu tham khảo mới sang trang Kiểm tra trích dẫn.
import { useEffect, useMemo, useRef, useState } from "react";
import { NextStep } from "@/components/CitationMatch";
import { useLocale } from "@/components/LocaleProvider";
import { explainIssue, matchCitations, splitDocument, splitList, toLines } from "@/lib/paper-check/citations";
import { translator, type Locale } from "@/lib/i18n";
import { dropNotes } from "@/lib/paper-check/drop-notes";
import { isProse, onlyReferences } from "@/lib/paper-check/only-references";
import { checkThesis, type Finding, type Group } from "@/lib/thesis/check";
import { readDocx, type Doc } from "@/lib/thesis/docx";
import { exampleDoc } from "@/lib/thesis/example";
import { NO_RULE, PRESETS, type Rule } from "@/lib/thesis/rules";
import { countThesisUse } from "@/lib/thesis/use-count";
import { DocxError } from "@/lib/thesis/zip";

const MAX_FILE = 60 * 1024 * 1024;
const ICON = { red: "✕", caution: "!", good: "✓", info: "i" } as const;

type NumberKey = Exclude<keyof Rule, "font">;
type Fields = Record<keyof Rule, string>;
const toFields = (r: Rule, locale: Locale): Fields =>
  Object.fromEntries(
    Object.entries(r).map(([k, v]) => [k, v === null ? "" : locale === "vi" && typeof v === "number" ? String(v).replace(".", ",") : String(v)]),
  ) as Fields;
const toNumber = (s: string) => {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
const NUMBERS: [NumberKey, string, string][] = [
  ["sizeFrom", "Font size from", "Cỡ chữ từ"],
  ["sizeTo", "to", "đến"],
  ["line", "Line spacing", "Giãn dòng"],
  ["top", "Top margin (cm)", "Lề trên (cm)"],
  ["bottom", "Bottom margin (cm)", "Lề dưới (cm)"],
  ["left", "Left margin (cm)", "Lề trái (cm)"],
  ["right", "Right margin (cm)", "Lề phải (cm)"],
];

function readProblem(file: File, e: unknown, locale: Locale): string {
  const t = translator(locale);
  const reason = e instanceof DocxError ? e.reason : "not-docx";
  if (reason === "too-big") {
    return t("This file is too large to read in the browser. Compress the pictures in Word (Picture Format, Compress Pictures) and try again.", "File này quá lớn để đọc trong trình duyệt. Bạn nén ảnh trong Word (Picture Format, Compress Pictures) rồi thử lại nhé.");
  }
  if (reason === "old-browser") return t("This browser cannot open Word files yet. Update it, or open this page in Chrome on a computer.", "Trình duyệt này chưa mở được file Word. Bạn cập nhật trình duyệt, hoặc mở trang bằng Chrome trên máy tính.");
  return /\.docx$/i.test(file.name)
    ? t("This file could not be read. If it has a password, remove it, save as .docx again and retry.", "Không đọc được file này. Nếu file có đặt mật khẩu thì bỏ mật khẩu, lưu lại dạng .docx rồi thử lại nhé.")
    : t("Only .docx files can be read. In Word choose Save As, Word Document; in Google Docs choose File, Download, Microsoft Word.", "Trang chỉ đọc được file .docx. Trong Word chọn Save As, Word Document; trong Google Docs chọn Tệp, Tải xuống, Microsoft Word.");
}

type Opened = { name: string; doc: Doc; sample: boolean };

export function ThesisCheck() {
  const locale = useLocale();
  const t = translator(locale);
  const presets = PRESETS.filter((p) => locale === "vi" || p.english);
  const [fields, setFields] = useState<Fields>(toFields(NO_RULE, locale));
  const [preset, setPreset] = useState("");
  const [file, setFile] = useState<Opened | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const turn = useRef(0);
  const results = useRef<HTMLLIElement>(null);
  const chosen = presets.find((p) => p.id === preset);

  // Trên điện thoại kết quả nằm dưới màn hình, nên đưa người dùng tới đó
  useEffect(() => {
    if (file || problem) results.current?.scrollIntoView({ block: "start" });
  }, [file, problem]);

  async function open(f: File) {
    const mine = ++turn.current;
    setBusy(true);
    setProblem("");
    setFile(null);
    try {
      if (f.size > MAX_FILE) throw new DocxError("too-big");
      const doc = await readDocx(new Uint8Array(await f.arrayBuffer()));
      if (mine === turn.current) {
        setFile({ name: f.name, doc, sample: false });
        countThesisUse("file");
      }
    } catch (e) {
      if (mine === turn.current) setProblem(readProblem(f, e, locale));
    }
    if (mine === turn.current) setBusy(false);
  }

  function openSample() {
    turn.current++;
    setBusy(false);
    setProblem("");
    setFile({ name: t("Sample essay", "Bài mẫu"), doc: exampleDoc(locale), sample: true });
  }

  const edit = (key: keyof Rule, value: string) => setFields((old) => ({ ...old, [key]: value }));

  return (
    <ol className="th-steps">
      <li className="box">
        <h3>{t("Choose your Word file", "Chọn file Word của bạn")}</h3>
        <div className="row start">
          <label className="btn th-pick">
            {t("Choose a .docx file", "Chọn file .docx")}
            <input
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => {
                const f = e.target.files?.[0];
                // Để chọn lại đúng file đó sau khi sửa trong Word vẫn chạy
                e.target.value = "";
                if (f) void open(f);
              }}
            />
          </label>
          <button type="button" className="chip" onClick={openSample}>
            {t("No file here? Try a sample", "Chưa có file? Xem bài mẫu")}
          </button>
        </div>
        <p className="rc-private">
          <strong>{t("Your file stays on your device.", "File không rời khỏi máy bạn.")}</strong>{" "}
          {t("It is read inside your browser, never uploaded or saved.", "Trang đọc file ngay trong trình duyệt, không gửi đi và không lưu lại.")}
        </p>
      </li>
      <li className="box">
        <h3>
          {t("Add the formatting rules", "Chọn quy định trình bày")} <span className="meta">{t("optional", "không bắt buộc")}</span>
        </h3>
        <label htmlFor="th-preset" className="lbl">
          {t("Skip this and the page only checks that your formatting is consistent.", "Bỏ qua bước này thì trang chỉ xem cả bài có thống nhất không.")}
        </label>
        <select
          id="th-preset"
          className="input"
          value={preset}
          onChange={(e) => {
            setPreset(e.target.value);
            setFields(toFields(presets.find((p) => p.id === e.target.value)?.rule ?? NO_RULE, locale));
          }}
        >
          <option value="">{t("No rules, or type my own", "Chưa chọn, hoặc tự nhập")}</option>
          {presets.map((p) => (
            <option key={p.id} value={p.id}>{t(p.english ?? p.name, p.name)}</option>
          ))}
        </select>
        {chosen ? (
          <p className="meta">
            <span>
              {t("Numbers from ", "Số lấy từ ")}
              <a href={chosen.source} target="_blank" rel="noopener noreferrer">{t("this guide", "văn bản này")}</a>
              {t(", read on 1 January 2027. Your teacher's instructions come first.", ", đọc ngày 1/1/2027. Khoa có thể đã đổi, bạn kiểm tra lại nhé.")}
            </span>
          </p>
        ) : null}
        <details className="th-own">
          <summary>{t("See or change the numbers", "Xem hoặc sửa từng con số")}</summary>
          <div className="th-rule">
            <label className="th-wide">
              {t("Font", "Phông chữ")}
              <input className="input" value={fields.font} placeholder="Times New Roman" onChange={(e) => edit("font", e.target.value)} />
            </label>
            {NUMBERS.map(([key, en, vi]) => (
              <label key={key}>
                {t(en, vi)}
                <input className="input" inputMode="decimal" autoComplete="off" value={fields[key]} onChange={(e) => edit(key, e.target.value)} />
              </label>
            ))}
          </div>
        </details>
      </li>
      <li className="box th-out" ref={results}>
        <h3>{t("Read the results", "Xem kết quả")}</h3>
        <div aria-live="polite">
          {busy ? <p className="meta">{t("Reading the file…", "Đang đọc file…")}</p> : null}
          {problem ? <p className="err">{problem}</p> : null}
          {file ? (
            <Report file={file} fields={fields} locale={locale} />
          ) : busy || problem ? null : (
            <p className="meta">
              {t("They appear here. Each one says what is wrong, where it is and how to fix it in Word.", "Kết quả hiện ở đây. Mỗi mục nói sai chỗ nào, nằm ở đâu và sửa trong Word thế nào.")}
            </p>
          )}
        </div>
      </li>
    </ol>
  );
}

function citationGroup(doc: Doc, locale: Locale): { group: Group; send: string[] } {
  const t = translator(locale);
  const text = doc.paras.filter((p) => !p.toc).map((p) => p.text).join("\n");
  const { body, list } = splitDocument(text);
  const sources = splitList(dropNotes(toLines(list ?? "")).join("\n")).filter((r) => !isProse(r));
  const name = t("Citations", "Trích dẫn");
  const one = (id: string, level: Finding["level"], title: string, detail: string, spots: Finding["spots"] = []): Finding => ({
    id, level, title, detail, spots: spots.slice(0, 6), count: spots.length,
  });
  if (!sources.length) {
    return { group: { name, findings: [one("list", "caution", t("No reference list found", "Không thấy danh mục tài liệu tham khảo"), t("The page looks for a line that says “References”, “Works cited” or “Bibliography” with the sources below it.", "Trang tìm một dòng riêng ghi “Tài liệu tham khảo” và các nguồn ở dưới."))] }, send: [] };
  }
  const r = matchCitations(body, sources);
  const send = onlyReferences(sources.map((t) => ({ text: t, inList: true }))).send.map((s) => s.text);
  if (r.style === "none") {
    return { group: { name, findings: [one("none", "info", t("No citations found in the text", "Không thấy trích dẫn nào trong bài"), t("The page reads the forms (Smith, 2020) and [1]. It cannot read footnotes yet.", "Trang đọc được dạng (Nguyễn Văn A, 2020) và [1]. Trích dẫn ở chú thích cuối trang thì chưa đọc được."))] }, send };
  }
  const findings: Finding[] = [];
  const where = (i: (typeof r.missing)[number]) => ({ text: `${i.label}: ${explainIssue(i, locale)}`, near: "" });
  const sure = r.missing.filter((i) => i.sure);
  const maybe = r.missing.filter((i) => !i.sure);
  if (sure.length) findings.push(one("missing", "red", t(`Citations missing from your reference list: ${sure.length}`, `${sure.length} trích dẫn không có trong danh mục`), t("Add the source to the list, or remove the citation.", "Thêm nguồn vào danh mục, hoặc bỏ trích dẫn."), sure.map(where)));
  if (r.check.length) findings.push(one("check", "caution", t(`Citations whose name or year does not match: ${r.check.length}`, `${r.check.length} trích dẫn có tên hoặc năm không khớp`), t("Compare the name and year in both places.", "So lại tên và năm ở hai nơi."), r.check.map(where)));
  if (r.uncited.length) {
    findings.push(one("uncited", "caution", t(`Sources in the list that you never cite: ${r.uncited.length}`, `${r.uncited.length} nguồn có trong danh mục mà bài không nhắc tới`), t("Cite them where you used them, or take them out of the list.", "Trích dẫn ở chỗ đã dùng, hoặc bỏ khỏi danh mục."), r.uncited.map((u) => ({ text: u.entry.raw, near: "" }))));
  }
  const undated = r.entries.filter((e) => !e.years.length);
  if (undated.length) {
    findings.push(one("undated", "caution", t(`Sources with no year: ${undated.length}`, `${undated.length} nguồn trong danh mục không thấy năm`), t("Add the year. If the source really has none, write “n.d.”.", "Thêm năm xuất bản. Nếu nguồn thật sự không ghi năm thì viết “không có ngày” hoặc “n.d.” theo kiểu khoa bạn dùng."), undated.map((e) => ({ text: e.raw, near: "" }))));
  }
  if (maybe.length) findings.push(one("maybe", "info", t(`Look like citations but are not in the list: ${maybe.length}`, `${maybe.length} chỗ trông giống trích dẫn nhưng không có trong danh mục`), t("Ignore these if they are only dates.", "Nếu chỉ là mốc thời gian thì bỏ qua."), maybe.map(where)));
  if (!findings.length) findings.push(one("match", "good", t("Citations and reference list match", "Trích dẫn và danh mục khớp nhau"), t(`Compared ${r.cited} citations with ${sources.length} sources.`, `Đã so ${r.cited} trích dẫn với ${sources.length} nguồn.`)));
  return { group: { name, findings }, send };
}

function Report({ file: { name, doc, sample }, fields, locale }: { file: Opened; fields: Fields; locale: Locale }) {
  const t = translator(locale);
  const citations = useMemo(() => citationGroup(doc, locale), [doc, locale]);
  const groups = useMemo(() => {
    const rule: Rule = { ...NO_RULE, font: fields.font.trim() };
    for (const [key] of NUMBERS) rule[key] = toNumber(fields[key]);
    return [...checkThesis(doc, rule, locale), citations.group];
  }, [doc, fields, citations, locale]);
  const all = groups.flatMap((g) => g.findings);
  const red = all.filter((f) => f.level === "red").length;
  const caution = all.filter((f) => f.level === "caution").length;
  const fine = all.filter((f) => f.level === "good");
  const level = red ? "red" : caution ? "caution" : "clear";

  return (
    <section className="rc-results">
      {sample ? (
        <p className="th-sample">
          {t("This is a made-up essay with mistakes in it, so you can see what the results look like. Choose your own file in step 1.", "Đây là bài tự đặt ra và cố ý có lỗi, để bạn xem kết quả trông thế nào. Muốn soát bài mình thì chọn file ở bước 1.")}
        </p>
      ) : null}
      <section className={`pc-overall lv-${level}`}>
        <span className="pc-icon" aria-hidden="true">{{ red: "✕", caution: "!", clear: "✓" }[level]}</span>
        <div>
          <h4>
            {red || caution
              ? t(`${red} to fix, ${caution} to look at again`, `${red} mục cần sửa, ${caution} mục nên xem lại`)
              : t("No problems found in what was checked", "Chưa thấy lỗi nào trong những mục đã soát")}
          </h4>
          <p className="th-name">{name}</p>
          <p className="meta">
            <span>
              {t("Start with the ✕ items, then the ! items. Fix them in Word, save, and choose the file again.", "Sửa mục ✕ trước, rồi tới mục !. Sửa trong Word, lưu lại, rồi chọn file lần nữa để soát lại.")}
            </span>
          </p>
        </div>
      </section>
      {groups.map((g) => {
        const open = g.findings.filter((f) => f.level !== "good");
        return open.length ? (
          <div key={g.name}>
            <h4 className="cm-title">{g.name}</h4>
            <FindingList findings={open} locale={locale} />
          </div>
        ) : null;
      })}
      {fine.length ? (
        <details className="rc-found">
          <summary>{t(`${fine.length} checks passed`, `${fine.length} mục đã ổn`)}</summary>
          <FindingList findings={fine} locale={locale} />
        </details>
      ) : null}
      {citations.send.length && !sample ? <NextStep list={citations.send} /> : null}
    </section>
  );
}

function FindingList({ findings, locale }: { findings: Finding[]; locale: Locale }) {
  const t = translator(locale);
  return (
    <ol className="rc-list">
      {findings.map((f) => (
        <li key={f.id} className={`pc-signal lv-${f.level}`}>
          <p className="pc-title">
            <span aria-hidden="true">{ICON[f.level]}</span> {f.title}
          </p>
          <p className="pc-detail">{f.detail}</p>
          {f.spots.length ? (
            <ul className="th-spots">
              {f.spots.map((s, i) => (
                <li key={i}>
                  {s.text}
                  {s.near && s.near !== s.text ? <span className="meta">{t("under", "ở mục")}: {s.near}</span> : null}
                </li>
              ))}
              {f.count > f.spots.length ? <li className="meta">{t(`and ${f.count - f.spots.length} more`, `và ${f.count - f.spots.length} chỗ khác`)}</li> : null}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
