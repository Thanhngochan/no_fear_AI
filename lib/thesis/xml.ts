// Đọc XML của Word thành cây đơn giản. Không dùng DOMParser để chạy được cả trong bộ test (Node).
export type Xml = { name: string; attrs: Record<string, string>; kids: Xml[]; text: string };

const TOKEN = /<!--[\s\S]*?-->|<[?!][^>]*>|<(\/?)([\w:.-]+)((?:[^<>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+)/g;
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

const decode = (s: string) =>
  s.includes("&")
    ? s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex?: string, dec?: string, name?: string) => {
        if (name) return NAMED[name] ?? all;
        const code = hex ? parseInt(hex, 16) : Number(dec);
        return code <= 0x10ffff ? String.fromCodePoint(code) : all;
      })
    : s;

export function parseXml(source: string): Xml {
  const root: Xml = { name: "", attrs: {}, kids: [], text: "" };
  const open = [root];
  for (const m of source.matchAll(TOKEN)) {
    const top = open[open.length - 1];
    if (m[5] !== undefined) {
      top.text += decode(m[5]);
    } else if (m[1]) {
      if (open.length > 1) open.pop();
    } else if (m[2]) {
      const attrs: Record<string, string> = {};
      for (const a of m[3].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[a[1]] = decode(a[2] ?? a[3]);
      const node: Xml = { name: m[2], attrs, kids: [], text: "" };
      top.kids.push(node);
      if (!m[4]) open.push(node);
    }
  }
  return root;
}

export const kid = (x: Xml | undefined, name: string) => x?.kids.find((k) => k.name === name);

/** Đi theo đường dẫn: path(styles, "w:styles", "w:docDefaults") */
export const path = (x: Xml | undefined, ...names: string[]) => names.reduce<Xml | undefined>(kid, x);

export function* every(x: Xml, name: string): Generator<Xml> {
  for (const k of x.kids) {
    if (k.name === name) yield k;
    yield* every(k, name);
  }
}
