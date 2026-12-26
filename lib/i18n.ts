// Hai ngôn ngữ của web. Tiếng Anh giữ nguyên địa chỉ cũ (/about), tiếng Việt nằm dưới /vi (/vi/about).
// File này không gọi server nên dùng được ở mọi nơi. Lấy ngôn ngữ của trang đang mở:
//  - trong Server Component: getLocale() / getT() (lib/i18n-server.ts)
//  - trong Client Component: useLocale() / useT() (components/LocaleProvider.tsx)
//  - trong Server Action:    getActionT() (lib/i18n-action.ts)
export const LOCALES = ["en", "vi"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", vi: "Tiếng Việt" };

// Header nội bộ do proxy.ts đặt, để Server Action biết người gửi đang ở bản nào
export const LOCALE_HEADER = "x-site-locale";
// Cookie nhớ ngôn ngữ người đọc tự chọn bằng nút chuyển
export const LOCALE_COOKIE = "lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

// t("Sign in", "Đăng nhập"): luôn viết hai thứ tiếng cạnh nhau, nên không thể quên dịch một chỗ
export type Translate = <X>(en: X, vi: X) => X;
export function translator(locale: Locale): Translate {
  return (en, vi) => (locale === "vi" ? vi : en);
}

// "/vi/about" -> { locale: "vi", path: "/about" }; "/about" (hoặc "/en/about" bên trong Next.js) -> { locale: "en", path: "/about" }
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const m = /^\/(en|vi)(?=[/?#]|$)/.exec(pathname);
  if (!m) return { locale: "en", path: pathname };
  const rest = pathname.slice(m[0].length);
  // Gộp các dấu "/" ở đầu: "/vi//trang-la.com" không được thành "//trang-la.com" (link ra ngoài)
  return { locale: m[1] as Locale, path: `/${rest.replace(/^\/+/, "")}` };
}

// Các đường dẫn chỉ có một bản, không thêm /vi
const SINGLE = /^\/(?:admin|auth)(?=[/?#]|$)/;

// Đường dẫn trong trang -> đường dẫn ở đúng ngôn ngữ. Link ra ngoài, "#neo" thì giữ nguyên.
export function localePath(locale: Locale, href: string): string {
  if (locale === "en" || !href.startsWith("/") || href.startsWith("//") || SINGLE.test(href)) return href;
  if (splitLocale(href).locale !== "en") return href;
  return href === "/" ? `/${locale}` : /^\/[?#]/.test(href) ? `/${locale}${href.slice(1)}` : `/${locale}${href}`;
}

// Có nên đưa người đọc sang bản tiếng Việt không? Chỉ khi đủ cả các điều kiện:
//  - mở một trang (không phải ảnh, API, robot tìm kiếm hay bản xem trước link: những thứ đó không gửi "document")
//  - địa chỉ IP ở Việt Nam (Vercel cho biết nước qua header x-vercel-ip-country)
//  - chưa tự chọn ngôn ngữ, và trang có bản tiếng Việt
// Link /vi thì ở nước nào cũng mở tiếng Việt, vì người gửi link muốn vậy.
export function shouldOpenVietnamese(req: {
  method: string;
  pathname: string;
  country: string | null;
  chosen: string | undefined;
  dest: string | null;
}): boolean {
  return (
    req.method === "GET" &&
    req.dest === "document" &&
    req.country === "VN" &&
    !isLocale(req.chosen) &&
    localePath("vi", req.pathname) !== req.pathname
  );
}
