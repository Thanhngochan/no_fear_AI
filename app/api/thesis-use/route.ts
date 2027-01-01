// Nhận một lượt dùng công cụ luận văn: chỉ có chữ "file" hoặc "answer" (lib/thesis/use-count.ts), rồi cộng 1 vào số đếm của ngày.
// Không đọc cookie, IP hay tài khoản, và không ghi gì khác.
import { after } from "next/server";
import { z } from "zod";
import { logThesisUse } from "@/lib/paper-check/events";
import { THESIS_USES } from "@/lib/thesis/use-count";

const bodySchema = z.strictObject({ use: z.enum(THESIS_USES) });

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 100) return new Response(null, { status: 413 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  after(() => logThesisUse(body.data.use));
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
