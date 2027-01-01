// Đọc file Word thành danh sách đoạn văn, kèm phông, cỡ chữ, giãn dòng, lề thật sự đang dùng
// (gộp mặc định của file, kiểu đoạn, kiểu chữ và định dạng gắn trực tiếp, theo đúng thứ tự của Word).
// Chạy trong trình duyệt: file không gửi đi đâu.
import { DocxError, readZip } from "./zip";
import { every, kid, parseXml, path, type Xml } from "./xml";

// Word dùng hai ô phông: ascii cho chữ không dấu, hAnsi cho chữ có dấu tiếng Việt
export type Run = { text: string; ascii: string; hAnsi: string; size: number };
export type Line = { times: number } | { points: number };
export type Para = {
  text: string;
  runs: Run[];
  heading: number | null; // 1 = Heading 1; null = không phải đề mục
  toc: boolean; // mục lục, danh mục bảng, danh mục hình
  captionStyle: boolean;
  inTable: boolean;
  drawing: boolean;
  autoNumber: boolean;
  align: string;
  line: Line;
  section: number;
};
export type Section = { width: number; height: number; top: number; bottom: number; left: number; right: number };
export type Doc = { paras: Para[]; sections: Section[]; tracked: number; comments: number; pages: number | null };

type Fonts = { ascii?: string; hAnsi?: string };
type RunProps = Fonts & { size?: number };
type ParaProps = { align?: string; line?: string; rule?: string; outline?: number; num?: string };
type Style = { name: string; base?: string; run: RunProps; para: ParaProps };

const cm = (twips: string | undefined) => ((Number(twips) || 0) / 1440) * 2.54;
const defined = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined)) as T;
const WIDE = /^(?:w:ins|w:hyperlink|w:smartTag|w:sdt|w:sdtContent|w:fldSimple|w:moveTo|w:customXml|w:dir|w:bdo)$/;

export async function readDocx(data: Uint8Array<ArrayBuffer>): Promise<Doc> {
  const parts = await readZip(data, ["word/document.xml", "word/styles.xml", "word/theme/theme1.xml", "docProps/app.xml"]);
  const main = parts.get("word/document.xml");
  if (!main) throw new DocxError("not-docx");
  const doc = readParts(main, parts.get("word/styles.xml") ?? "", parts.get("word/theme/theme1.xml") ?? "");
  // Số trang do Word ghi lại ở lần lưu gần nhất; Google Docs thì không ghi
  const pages = Number(parts.get("docProps/app.xml")?.match(/<Pages>(\d+)<\/Pages>/)?.[1]);
  return { ...doc, pages: pages > 1 ? pages : null };
}

export function readParts(documentXml: string, stylesXml: string, themeXml: string): Doc {
  const theme = readTheme(themeXml);
  const { styles, run: baseRun, para: basePara, normal } = readStyles(stylesXml, theme);
  const body = path(parseXml(documentXml), "w:document", "w:body");
  if (!body) throw new DocxError("not-docx");

  const chain = (id: string | undefined): Style[] => {
    const out: Style[] = [];
    for (let s = id ? styles.get(id) : undefined; s && !out.includes(s); s = s.base ? styles.get(s.base) : undefined) out.unshift(s);
    return out;
  };

  const paras: Para[] = [];
  const sections: Section[] = [];

  function addPara(p: Xml, inTable: boolean, inToc: boolean) {
    const pPr = kid(p, "w:pPr");
    const own = chain(kid(pPr, "w:pStyle")?.attrs["w:val"] ?? normal);
    const pp: ParaProps = Object.assign({}, basePara, ...own.map((s) => s.para), paraProps(pPr));
    const rp: RunProps = Object.assign({}, baseRun, ...own.map((s) => s.run));
    const names = own.map((s) => s.name);
    const runs: Run[] = [];
    let drawing = false;

    (function collect(x: Xml) {
      for (const k of x.kids) {
        if (WIDE.test(k.name)) collect(k);
        else if (k.name === "w:r") {
          const rPr = kid(k, "w:rPr");
          const r: RunProps = Object.assign({}, rp, ...chain(kid(rPr, "w:rStyle")?.attrs["w:val"]).map((s) => s.run), runProps(rPr, theme));
          let text = "";
          for (const c of k.kids) {
            if (c.name === "w:t") text += c.text;
            else if (c.name === "w:tab") text += "\t";
            else if (c.name === "w:br" || c.name === "w:cr") text += " ";
            else if (c.name === "w:noBreakHyphen") text += "-";
            else if (/^(?:w:drawing|w:pict|w:object|mc:AlternateContent)$/.test(c.name)) drawing = true;
          }
          if (text) {
            const ascii = r.ascii ?? r.hAnsi ?? "Times New Roman";
            runs.push({ text, ascii, hAnsi: r.hAnsi ?? ascii, size: r.size ?? 10 });
          }
        }
      }
    })(p);

    const level = pp.outline ?? 9;
    paras.push({
      text: runs.map((r) => r.text).join(""),
      runs,
      heading: level < 9 ? level + 1 : null,
      toc: inToc || names.some((n) => /^(?:toc \d|toc heading|table of figures)$/.test(n)),
      captionStyle: names.includes("caption"),
      inTable,
      drawing,
      autoNumber: pp.num !== undefined && pp.num !== "0",
      align: pp.align ?? "left",
      line:
        pp.rule === "exact" || pp.rule === "atLeast"
          ? { points: Number(pp.line) / 20 }
          : { times: pp.line ? Number(pp.line) / 240 : 1 },
      section: sections.length,
    });
    const sect = kid(pPr, "w:sectPr");
    if (sect) sections.push(readSection(sect));
  }

  (function walk(x: Xml, inTable: boolean, inToc: boolean) {
    for (const k of x.kids) {
      if (k.name === "w:p") addPara(k, inTable, inToc);
      else if (k.name === "w:sdt") {
        const gallery = path(k, "w:sdtPr", "w:docPartObj", "w:docPartGallery")?.attrs["w:val"];
        walk(k, inTable, inToc || gallery === "Table of Contents");
      } else if (k.name === "w:tbl") walk(k, true, inToc);
      else if (/^w:(?:tr|tc|sdtContent|customXml|ins|moveTo)$/.test(k.name)) walk(k, inTable, inToc);
    }
  })(body, false, false);
  const last = kid(body, "w:sectPr");
  if (last) sections.push(readSection(last));

  const count = (...names: string[]) => names.reduce((n, name) => n + [...every(body, name)].length, 0);
  return { paras, sections, tracked: count("w:ins", "w:del", "w:moveFrom"), comments: count("w:commentReference"), pages: null };
}

function readSection(x: Xml): Section {
  const size = kid(x, "w:pgSz")?.attrs ?? {};
  const mar = kid(x, "w:pgMar")?.attrs ?? {};
  return {
    width: cm(size["w:w"]),
    height: cm(size["w:h"]),
    // Số âm trong Word nghĩa là "đúng bằng", không phải lề âm
    top: Math.abs(cm(mar["w:top"])),
    bottom: Math.abs(cm(mar["w:bottom"])),
    left: cm(mar["w:left"] ?? mar["w:start"]) + cm(mar["w:gutter"]),
    right: cm(mar["w:right"] ?? mar["w:end"]),
  };
}

type Theme = { major?: string; minor?: string };

function readTheme(source: string): Theme {
  const scheme = path(parseXml(source), "a:theme", "a:themeElements", "a:fontScheme");
  const face = (name: string) => path(scheme, name, "a:latin")?.attrs.typeface || undefined;
  return { major: face("a:majorFont"), minor: face("a:minorFont") };
}

function runProps(rPr: Xml | undefined, theme: Theme): RunProps {
  const fonts = kid(rPr, "w:rFonts")?.attrs ?? {};
  // Phông theo chủ đề (asciiTheme) được ưu tiên hơn tên phông ghi thẳng
  const pick = (slot: string) => {
    const t = fonts[`w:${slot}Theme`];
    return (t && (t.startsWith("major") ? theme.major : theme.minor)) || fonts[`w:${slot}`] || undefined;
  };
  const size = kid(rPr, "w:sz")?.attrs["w:val"];
  return defined({ ascii: pick("ascii"), hAnsi: pick("hAnsi"), size: size ? Number(size) / 2 : undefined });
}

function paraProps(pPr: Xml | undefined): ParaProps {
  const spacing = kid(pPr, "w:spacing")?.attrs ?? {};
  const outline = kid(pPr, "w:outlineLvl")?.attrs["w:val"];
  const line = spacing["w:line"];
  return defined({
    align: kid(pPr, "w:jc")?.attrs["w:val"],
    line,
    rule: line ? (spacing["w:lineRule"] ?? "auto") : undefined,
    outline: outline === undefined ? undefined : Number(outline),
    num: path(pPr, "w:numPr", "w:numId")?.attrs["w:val"],
  });
}

function readStyles(source: string, theme: Theme) {
  const root = kid(parseXml(source), "w:styles");
  const defaults = kid(root, "w:docDefaults");
  const styles = new Map<string, Style>();
  let normal: string | undefined;
  for (const s of root?.kids ?? []) {
    if (s.name !== "w:style") continue;
    const id = s.attrs["w:styleId"];
    const name = (kid(s, "w:name")?.attrs["w:val"] ?? id).toLowerCase();
    if (s.attrs["w:type"] === "paragraph" && /^(?:1|true|on)$/.test(s.attrs["w:default"] ?? "")) normal = id;
    const para = paraProps(kid(s, "w:pPr"));
    const level = name.match(/^heading ([1-9])$/)?.[1];
    if (level && para.outline === undefined) para.outline = Number(level) - 1;
    styles.set(id, { name, base: kid(s, "w:basedOn")?.attrs["w:val"], run: runProps(kid(s, "w:rPr"), theme), para });
  }
  return {
    styles,
    normal,
    run: runProps(path(defaults, "w:rPrDefault", "w:rPr"), theme),
    para: paraProps(path(defaults, "w:pPrDefault", "w:pPr")),
  };
}
