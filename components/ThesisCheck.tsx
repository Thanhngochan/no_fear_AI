"use client";
// Soát file Word của luận văn. File được đọc ngay trong trình duyệt: không có <form>, không gọi fetch hay server action nào.
// Chỉ khi người dùng bấm "Tra cứu các nguồn này" thì danh mục tài liệu tham khảo mới sang trang Kiểm tra trích dẫn.
import { useMemo, useRef, useState } from "react";
import { NextStep } from "@/components/CitationMatch";
import { explainIssue, matchCitations, splitDocument, splitList, toLines } from "@/lib/paper-check/citations";
import { dropNotes } from "@/lib/paper-check/drop-notes";
import { isProse, onlyReferences } from "@/lib/paper-check/only-references";
import { checkThesis, type Finding, type Group } from "@/lib/thesis/check";
import { readDocx, type Doc } from "@/lib/thesis/docx";
import { NO_RULE, PRESETS, type Rule } from "@/lib/thesis/rules";
import { countThesisUse } from "@/lib/thesis/use-count";
import { DocxError } from "@/lib/thesis/zip";

const MAX_FILE = 60 * 1024 * 1024;
const ICON = { red: "✕", caution: "!", good: "✓", info: "i" } as const;

type NumberKey = Exclude<keyof Rule, "font">;
type Fields = Record<keyof Rule, string>;
const toFields = (r: Rule): Fields =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v === null ? "" : String(v).replace(".", ",")])) as Fields;
const toNumber = (s: string) => {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
const NUMBERS: [NumberKey, string][] = [
  ["sizeFrom", "Cỡ chữ từ"],
  ["sizeTo", "đến"],
  ["line", "Giãn dòng"],
  ["top", "Lề trên (cm)"],
  ["bottom", "Lề dưới (cm)"],
  ["left", "Lề trái (cm)"],
  ["right", "Lề phải (cm)"],
];

function readProblem(file: File, e: unknown): string {
  const reason = e instanceof DocxError ? e.reason : "not-docx";
  if (reason === "too-big") return "File này quá lớn để đọc trong trình duyệt. Bạn nén ảnh trong Word (Picture Format, Compress Pictures) rồi thử lại nhé.";
  if (reason === "old-browser") return "Trình duyệt này chưa mở được file Word. Bạn cập nhật trình duyệt, hoặc mở trang bằng Chrome trên máy tính.";
  return /\.docx$/i.test(file.name)
    ? "Không đọc được file này. Nếu file có đặt mật khẩu thì bỏ mật khẩu, lưu lại dạng .docx rồi thử lại nhé."
    : "Trang chỉ đọc được file .docx. Trong Word chọn Save As, Word Document; trong Google Docs chọn Tệp, Tải xuống, Microsoft Word.";
}

export function ThesisCheck() {
  const [fields, setFields] = useState<Fields>(toFields(NO_RULE));
  const [preset, setPreset] = useState("");
  const [file, setFile] = useState<{ name: string; doc: Doc } | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const turn = useRef(0);
  const source = PRESETS.find((p) => p.id === preset)?.source;

  async function open(f: File) {
    const mine = ++turn.current;
    setBusy(true);
    setProblem("");
    setFile(null);
    try {
      if (f.size > MAX_FILE) throw new DocxError("too-big");
      const doc = await readDocx(new Uint8Array(await f.arrayBuffer()));
      if (mine === turn.current) {
        setFile({ name: f.name, doc });
        countThesisUse("file");
      }
    } catch (e) {
      if (mine === turn.current) setProblem(readProblem(f, e));
    }
    if (mine === turn.current) setBusy(false);
  }

  const edit = (key: keyof Rule, value: string) => setFields((old) => ({ ...old, [key]: value }));

  return (
    <>
      <div className="box">
        <p className="th-first">
          <strong>Quy định của khoa bạn</strong>
        </p>
        <label htmlFor="th-preset" className="lbl">Điền nhanh từ một mẫu, rồi sửa cho đúng khoa mình</label>
        <select
          id="th-preset"
          className="input"
          value={preset}
          onChange={(e) => {
            setPreset(e.target.value);
            setFields(toFields(PRESETS.find((p) => p.id === e.target.value)?.rule ?? NO_RULE));
          }}
        >
          <option value="">Tự nhập</option>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        {source ? (
          <p className="meta">
            <span>
              Số lấy từ <a href={source} target="_blank" rel="noopener noreferrer">văn bản này</a>, đọc ngày 1/1/2027. Khoa có thể đã đổi, bạn kiểm tra lại nhé.
            </span>
          </p>
        ) : null}
        <div className="th-rule">
          <label className="th-wide">
            Phông chữ
            <input className="input" value={fields.font} placeholder="Times New Roman" onChange={(e) => edit("font", e.target.value)} />
          </label>
          {NUMBERS.map(([key, name]) => (
            <label key={key}>
              {name}
              <input className="input" inputMode="decimal" autoComplete="off" value={fields[key]} onChange={(e) => edit(key, e.target.value)} />
            </label>
          ))}
        </div>
        <p className="meta">Ô nào để trống thì trang chỉ xem cả bài có thống nhất không.</p>
        <label htmlFor="th-file" className="lbl gap">Chọn file luận văn (.docx)</label>
        <input
          id="th-file"
          className="th-file"
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => {
            const f = e.target.files?.[0];
            // Để chọn lại đúng file đó sau khi sửa trong Word vẫn chạy
            e.target.value = "";
            if (f) void open(f);
          }}
        />
        <p className="rc-private">
          <strong>File không rời khỏi máy bạn.</strong> Trang đọc file ngay trong trình duyệt, không gửi đi và không lưu lại.
        </p>
      </div>
      <div aria-live="polite">
        {busy ? <p className="meta">Đang đọc file…</p> : null}
        {problem ? <p className="err">{problem}</p> : null}
        {file ? <Report name={file.name} doc={file.doc} fields={fields} /> : null}
      </div>
    </>
  );
}

function citationGroup(doc: Doc): { group: Group; send: string[] } {
  const text = doc.paras.filter((p) => !p.toc).map((p) => p.text).join("\n");
  const { body, list } = splitDocument(text);
  const sources = splitList(dropNotes(toLines(list ?? "")).join("\n")).filter((r) => !isProse(r));
  const name = "Trích dẫn";
  const one = (id: string, level: Finding["level"], title: string, detail: string, spots: Finding["spots"] = []): Finding => ({
    id, level, title, detail, spots: spots.slice(0, 6), count: spots.length,
  });
  if (!sources.length) {
    return { group: { name, findings: [one("list", "caution", "Không thấy danh mục tài liệu tham khảo", "Trang tìm một dòng riêng ghi “Tài liệu tham khảo” và các nguồn ở dưới.")] }, send: [] };
  }
  const r = matchCitations(body, sources);
  const send = onlyReferences(sources.map((t) => ({ text: t, inList: true }))).send.map((s) => s.text);
  if (r.style === "none") {
    return { group: { name, findings: [one("none", "info", "Không thấy trích dẫn nào trong bài", "Trang đọc được dạng (Nguyễn Văn A, 2020) và [1]. Trích dẫn ở chú thích cuối trang thì chưa đọc được.")] }, send };
  }
  const findings: Finding[] = [];
  const where = (i: (typeof r.missing)[number]) => ({ text: `${i.label}: ${explainIssue(i, "vi")}`, near: "" });
  const sure = r.missing.filter((i) => i.sure);
  const maybe = r.missing.filter((i) => !i.sure);
  if (sure.length) findings.push(one("missing", "red", `${sure.length} trích dẫn không có trong danh mục`, "Thêm nguồn vào danh mục, hoặc bỏ trích dẫn.", sure.map(where)));
  if (r.check.length) findings.push(one("check", "caution", `${r.check.length} trích dẫn có tên hoặc năm không khớp`, "So lại tên và năm ở hai nơi.", r.check.map(where)));
  if (r.uncited.length) {
    findings.push(one("uncited", "caution", `${r.uncited.length} nguồn có trong danh mục mà bài không nhắc tới`, "Trích dẫn ở chỗ đã dùng, hoặc bỏ khỏi danh mục.", r.uncited.map((u) => ({ text: u.entry.raw, near: "" }))));
  }
  const undated = r.entries.filter((e) => !e.years.length);
  if (undated.length) {
    findings.push(one("undated", "caution", `${undated.length} nguồn trong danh mục không thấy năm`, "Thêm năm xuất bản. Nếu nguồn thật sự không ghi năm thì viết “không có ngày” hoặc “n.d.” theo kiểu khoa bạn dùng.", undated.map((e) => ({ text: e.raw, near: "" }))));
  }
  if (maybe.length) findings.push(one("maybe", "info", `${maybe.length} chỗ trông giống trích dẫn nhưng không có trong danh mục`, "Nếu chỉ là mốc thời gian thì bỏ qua.", maybe.map(where)));
  if (!findings.length) findings.push(one("match", "good", "Trích dẫn và danh mục khớp nhau", `Đã so ${r.cited} trích dẫn với ${sources.length} nguồn.`));
  return { group: { name, findings }, send };
}

function Report({ name, doc, fields }: { name: string; doc: Doc; fields: Fields }) {
  const citations = useMemo(() => citationGroup(doc), [doc]);
  const groups = useMemo(() => {
    const rule: Rule = { ...NO_RULE, font: fields.font.trim() };
    for (const [key] of NUMBERS) rule[key] = toNumber(fields[key]);
    return [...checkThesis(doc, rule), citations.group].filter((g) => g.findings.length);
  }, [doc, fields, citations]);
  const all = groups.flatMap((g) => g.findings);
  const red = all.filter((f) => f.level === "red").length;
  const caution = all.filter((f) => f.level === "caution").length;
  const level = red ? "red" : caution ? "caution" : "clear";

  return (
    <section className="rc-results">
      <section className={`pc-overall lv-${level}`}>
        <span className="pc-icon" aria-hidden="true">{{ red: "✕", caution: "!", clear: "✓" }[level]}</span>
        <div>
          <h2>{red || caution ? `${red} mục cần sửa, ${caution} mục nên xem lại` : "Chưa thấy lỗi nào trong những mục đã soát"}</h2>
          <p className="th-name">{name}</p>
          <p className="meta">Sửa trong Word, lưu lại, rồi chọn file lần nữa để soát lại.</p>
        </div>
      </section>
      {groups.map((g) => (
        <div key={g.name}>
          <h3 className="cm-title">{g.name}</h3>
          <ol className="rc-list">
            {g.findings.map((f) => (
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
                        {s.near && s.near !== s.text ? <span className="meta">ở mục: {s.near}</span> : null}
                      </li>
                    ))}
                    {f.count > f.spots.length ? <li className="meta">và {f.count - f.spots.length} chỗ khác</li> : null}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ))}
      {citations.send.length ? <NextStep list={citations.send} /> : null}
    </section>
  );
}
