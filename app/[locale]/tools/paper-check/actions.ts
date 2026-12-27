"use server";
// Nút 👍👎, nút chia sẻ và nút copy trích dẫn gọi hàm này để ghi thống kê.
// Dữ liệu từ trình duyệt được kiểm tra bằng Zod; database kiểm tra thêm một lần nữa.
import { z } from "zod";
import { logPaperCheckEvent } from "@/lib/paper-check/events";
import { PC_COPY_EVENTS, PC_INPUT_KINDS, PC_RESULTS } from "@/lib/paper-check/outcome";

const schema = z.object({
  event: z.enum(["helpful", "not_helpful", "share", ...PC_COPY_EVENTS]),
  kind: z.enum(PC_INPUT_KINDS),
  result: z.enum(PC_RESULTS),
});

export async function recordPaperCheckAction(input: unknown): Promise<void> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return;
  const { event, kind, result } = parsed.data;
  await logPaperCheckEvent(event, { kind, result });
}
