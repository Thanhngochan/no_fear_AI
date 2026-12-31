// Next.js 16 gọi file này là "proxy" (trước đây tên là middleware.ts).
// Việc của nó: chọn ngôn ngữ theo địa chỉ trang và IP, đặt CSP, làm mới phiên đăng nhập.
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, newNonce } from "@/lib/csp";
import { LOCALE_COOKIE, LOCALE_HEADER, localePath, shouldOpenVietnamese, splitLocale } from "@/lib/i18n";
import { unglue } from "@/lib/glued-path";
import { updateSession } from "@/lib/supabase/proxy";

// Không thuộc bản ngôn ngữ nào (nằm ngoài app/[locale])
const NO_LOCALE = /^\/(?:api\/|auth\/|_vercel\/|sitemap\.xml$|robots\.txt$)/;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { locale, path } = splitLocale(pathname);
  const goTo = (to: string, status: 307 | 308) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    return NextResponse.redirect(url, { status, headers: { "Cache-Control": "private, no-store" } });
  };

  // Mỗi trang chỉ có một địa chỉ: /en/about -> /about, /vi/admin -> /admin.
  // Trừ ảnh xem trước: Next.js tự ghi link /en/opengraph-image vào thẻ meta, nên trả ảnh luôn, không chuyển hướng.
  const internalImage = locale === "en" && pathname !== path && path.endsWith("/opengraph-image");
  if (pathname !== path && localePath(locale, path) !== pathname && !internalImage) return goTo(path, 308);

  const page = unglue(path);
  if (page) return goTo(localePath(locale, page), 307);

  // IP ở Việt Nam và chưa tự chọn ngôn ngữ: mở bản tiếng Việt của đúng trang đó.
  // Chỉ đọc mã nước Vercel gửi kèm request, không lưu địa chỉ IP.
  if (
    !NO_LOCALE.test(pathname) &&
    shouldOpenVietnamese({
      method: request.method,
      pathname,
      country: request.headers.get("x-vercel-ip-country"),
      chosen: request.cookies.get(LOCALE_COOKIE)?.value,
      dest: request.headers.get("sec-fetch-dest"),
    })
  ) {
    return goTo(localePath("vi", pathname), 307);
  }

  // Mỗi lượt tải trang có một nonce mới. Đặt vào header của REQUEST để Next.js
  // gắn nonce cho script của nó, và vào header của RESPONSE để trình duyệt áp dụng.
  const csp = buildCsp(newNonce());
  request.headers.set("content-security-policy", csp);
  request.headers.set(LOCALE_HEADER, locale);

  // Trang tiếng Anh không có /en trên thanh địa chỉ, nhưng bên trong Next.js là app/[locale] với locale = "en"
  let rewriteTo: URL | undefined;
  if (locale === "en" && !internalImage && !NO_LOCALE.test(pathname)) {
    rewriteTo = request.nextUrl.clone();
    rewriteTo.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  }

  const response = await updateSession(request, rewriteTo);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Bỏ qua file tĩnh và ảnh để web nhanh hơn
  matcher: ["/((?!_next/static|_next/image|favicon.ico|motion.css|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
