// Next.js 16 gọi file này là "proxy" (trước đây tên là middleware.ts).
import { type NextRequest } from "next/server";
import { buildCsp, newNonce } from "@/lib/csp";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Mỗi lượt tải trang có một nonce mới. Đặt vào header của REQUEST để Next.js
  // gắn nonce cho script của nó, và vào header của RESPONSE để trình duyệt áp dụng.
  const csp = buildCsp(newNonce());
  request.headers.set("content-security-policy", csp);

  const response = await updateSession(request);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Bỏ qua file tĩnh và ảnh để web nhanh hơn
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
