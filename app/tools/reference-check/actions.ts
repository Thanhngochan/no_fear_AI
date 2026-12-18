"use server";
// Kiểm tra cả danh sách tài liệu tham khảo. Thứ tự: Zod -> chống bot -> tra từng trích dẫn.
// Mỗi trích dẫn tốn vài lượt gọi API, nên giới hạn MAX_REFERENCES trích dẫn mỗi lần.
import { after } from "next/server";
import { z } from "zod";
import { verifyTurnstile } from "@/lib/turnstile";
import { logPaperCheckEvent } from "@/lib/paper-check/events";
import type { PcResult } from "@/lib/paper-check/outcome";
import { MAX_LIST_LENGTH, MAX_REFERENCES, parseReference, splitReferences } from "@/lib/paper-check/references";
import { lookupReference, mapLimit, type RefResult } from "@/lib/paper-check/reference-lookup";

export type ReferenceCheckState =
  | { ok: false; message: string }
  | { ok: true; results: RefResult[]; skipped: number; outcome: PcResult }
  | null;

const textSchema = z
  .string()
  .trim()
  .min(15, "Paste at least one full reference.")
  .max(MAX_LIST_LENGTH, `That is too long. Paste at most ${MAX_LIST_LENGTH.toLocaleString("en-US")} characters.`);

// Kết quả chung cho thống kê: điều đáng lo nhất trong danh sách
function summarize(results: RefResult[]): PcResult {
  if (results.some((r) => r.status === "retracted")) return "red";
  if (results.some((r) => r.status === "not_found")) return "title_none";
  if (results.some((r) => r.status === "check")) return "title_close";
  if (results.every((r) => r.status === "error")) return "error";
  return "clear";
}

export async function checkReferenceList(
  _prev: ReferenceCheckState,
  formData: FormData,
): Promise<ReferenceCheckState> {
  const text = textSchema.safeParse(formData.get("refs") ?? "");
  if (!text.success) return { ok: false, message: text.error.issues[0]?.message ?? "Invalid input." };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: "Bot check failed. Please try again." };
  }

  const refs = splitReferences(text.data);
  if (!refs.length) return { ok: false, message: "No references found. Put each reference on its own line." };

  const checked = refs.slice(0, MAX_REFERENCES).map(parseReference);
  // 4 trích dẫn cùng lúc: đủ nhanh mà không dồn quá nhiều yêu cầu vào Crossref/OpenAlex
  const results = await mapLimit(checked, 4, lookupReference);
  const outcome = summarize(results);
  after(() => logPaperCheckEvent("check", { kind: "list", result: outcome }));
  return { ok: true, results, skipped: Math.max(0, refs.length - MAX_REFERENCES), outcome };
}
