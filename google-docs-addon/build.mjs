// Gói lib/paper-check/docs-sidebar.ts vào giữa hai dòng đánh dấu trong Sidebar.html. Chạy: npm run build:addon
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const SIDEBAR = fileURLToPath(new URL("./Sidebar.html", import.meta.url));
const START = "/* BEGIN shared code: made by npm run build:addon, do not edit here */\n";
const END = "/* END shared code */";

export function withSharedCode(html) {
  const { outputFiles } = buildSync({
    entryPoints: [fileURLToPath(new URL("../lib/paper-check/docs-sidebar.ts", import.meta.url))],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "NoFear",
    target: "es2020",
    charset: "utf8",
    minifySyntax: false,
  });
  // Đường dẫn file ở đầu mỗi phần phụ thuộc thư mục đang đứng, nên bỏ đi để kết quả luôn giống nhau
  const code = outputFiles[0].text.replace(/^\s*\/\/ .*\.ts\n/gm, "");
  // "<?" và "?>" là lệnh của HtmlService, "</script" đóng thẻ sớm: có là thanh bên hỏng
  if (/<\?|\?>|<\/script/i.test(code)) throw new Error("Shared code contains a sequence that breaks Apps Script templates");
  const from = html.indexOf(START) + START.length;
  const to = html.indexOf(END);
  if (from < START.length || to < from) throw new Error("Markers not found in Sidebar.html");
  return html.slice(0, from) + code + html.slice(to);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(SIDEBAR, withSharedCode(readFileSync(SIDEBAR, "utf8")));
}
