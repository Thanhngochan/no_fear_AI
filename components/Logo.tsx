// Logo No Fear AI: chữ N, nét cuối màu cam vút lên thành dấu tick "đã kiểm tra".
// Sửa hình thì sửa cả app/icon.svg, rồi xuất lại app/apple-icon.png và app/favicon.ico cho khớp.
export const LOGO_N = "M17 47V19L35 46";
export const LOGO_TICK = "M35 46L50 16";

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg className="logo-mark" viewBox="0 0 64 64" width={size} height={size} fill="none" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#2340e0" />
      <path d={LOGO_N} stroke="#fff" />
      <path className="logo-tick" d={LOGO_TICK} stroke="#ff7a1a" pathLength={1} />
    </svg>
  );
}
