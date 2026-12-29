// Nhận sự kiện check_run: chỉ có nhóm "1", "2" hoặc "3+" (lib/check-visits.ts), rồi cộng 1 vào số đếm của ngày.
// Không đọc cookie, IP hay tài khoản, và không ghi gì khác.
import { after } from "next/server";
import { z } from "zod";
import { VISIT_GROUPS } from "@/lib/check-visits";
import { logCheckRun } from "@/lib/paper-check/events";

const bodySchema = z.strictObject({ event: z.literal("check_run"), group: z.enum(VISIT_GROUPS) });

export async function POST(request: Request) {
  // Trang khác không gọi được từ trình duyệt của người đọc
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 200) return new Response(null, { status: 413 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  after(() => logCheckRun(body.data.group));
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
