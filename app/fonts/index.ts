// Phông của web: Fraunces cho tiêu đề, Inter cho chữ thường. File phông và lý do tự làm: build.py.
import localFont from "next/font/local";

const serifCore = localFont({ src: "./fraunces-core.woff2", weight: "600 700", variable: "--font-serif-core", adjustFontFallback: "Times New Roman" });
const sansCore = localFont({ src: "./inter-core.woff2", weight: "400 700", variable: "--font-sans-core", adjustFontFallback: "Arial" });

// Chữ cái châu Âu khác (ł, š, ő...): chỉ tải khi trang có dùng. unicode-range phải khớp với EXT trong build.py.
const serifExt = localFont({
  src: "./fraunces-ext.woff2",
  weight: "600 700",
  variable: "--font-serif-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+100-101,U+104-10F,U+112-127,U+12A-130,U+132-151,U+154-167,U+16A-19F,U+1A2-1AE,U+1B1-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1E00-1E9F,U+1EFA-1EFF,U+2020,U+20A0-20AA,U+20AD-20C4,U+2113" },
  ],
});
const sansExt = localFont({
  src: "./inter-ext.woff2",
  weight: "400 700",
  variable: "--font-sans-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+100-101,U+104-10F,U+112-127,U+12A-130,U+132-151,U+154-167,U+16A-19F,U+1A2-1AE,U+1B1-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1E00-1E9F,U+1EFA-1EFF,U+2020,U+20A0-20AA,U+20AD-20C4,U+2113" },
  ],
});

// --font-serif và --font-sans được ghép từ các biến này trong globals.css
export const fontClasses = [serifCore, serifExt, sansCore, sansExt].map((f) => f.variable).join(" ");
