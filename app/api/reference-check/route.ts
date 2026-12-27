// Reference Check cho thanh bên Google Docs (mã của thanh bên nằm ở google-docs-addon/).
// Không dùng cookie, không lưu trích dẫn; thống kê chỉ ghi loại kết quả như trên web.
import { after } from "next/server";
import { checkReferences } from "@/lib/paper-check/check-list";
import { forSidebar, isSidebarOrigin, MAX_BODY_BYTES, readDocsRequest } from "@/lib/paper-check/docs-request";
import { logPaperCheckEvent } from "@/lib/paper-check/events";

// 25 trích dẫn cần vài chục lượt gọi API: cho phép tối đa 60 giây, giống trang Reference Check
export const maxDuration = 60;

function cors(origin: string): HeadersInit {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
}

const refuse = () => new Response(null, { status: 403, headers: { Vary: "Origin" } });

export function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  return isSidebarOrigin(origin) ? new Response(null, { status: 204, headers: cors(origin) }) : refuse();
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!isSidebarOrigin(origin)) return refuse();
  const headers = cors(origin);

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return Response.json({ error: "too_large" }, { status: 413, headers });
  }
  const input = readDocsRequest(await request.text());
  if (!input) return Response.json({ error: "invalid" }, { status: 400, headers });

  const { results, outcome } = await checkReferences(input.references, input.locale);
  after(() => logPaperCheckEvent("check", { kind: "list", result: outcome }));
  return Response.json({ results: forSidebar(results, input.version) }, { headers });
}
