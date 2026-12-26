"use server";
// Kiểm tra cả danh sách tài liệu tham khảo. Thứ tự: Zod -> chống bot -> tra từng trích dẫn.
// Mỗi trích dẫn tốn vài lượt gọi API, nên giới hạn MAX_REFERENCES trích dẫn mỗi lần.
import { after } from "next/server";
import { z } from "zod";
import { verifyTurnstile } from "@/lib/turnstile";
import { translator, type Translate } from "@/lib/i18n";
import { getActionLocale } from "@/lib/i18n-action";
import { logPaperCheckEvent } from "@/lib/paper-check/events";
import type { PcResult } from "@/lib/paper-check/outcome";
import { MAX_LIST_LENGTH, MAX_REFERENCES, parseReference, splitReferences } from "@/lib/paper-check/references";
import { lookupReference, mapLimit, type RefResult } from "@/lib/paper-check/reference-lookup";

export type ReferenceCheckState =
  | { ok: false; message: string }
  | { ok: true; results: RefResult[]; skipped: number; outcome: PcResult }
  | null;

const textSchema = (t: Translate) =>
  z
    .string()
    .trim()
    .min(15, t("Paste at least one full reference.", "Bạn dán ít nhất một trích dẫn đầy đủ nhé."))
    .max(
      MAX_LIST_LENGTH,
      t(
        `That is too long. Paste at most ${MAX_LIST_LENGTH.toLocaleString("en-US")} characters.`,
        `Danh sách dài quá. Bạn dán tối đa ${MAX_LIST_LENGTH.toLocaleString("vi-VN")} ký tự nhé.`,
      ),
    );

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
  const locale = await getActionLocale();
  const t = translator(locale);
  const text = textSchema(t).safeParse(formData.get("refs") ?? "");
  if (!text.success) return { ok: false, message: text.error.issues[0]?.message ?? t("Invalid input.", "Nội dung chưa hợp lệ.") };

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null))) {
    return { ok: false, message: t("Bot check failed. Please try again.", "Chưa xác nhận được bạn không phải robot. Bạn thử lại nhé.") };
  }

  const refs = splitReferences(text.data);
  if (!refs.length) return { ok: false, message: t("No references found. Put each reference on its own line.", "Không thấy trích dẫn nào. Bạn để mỗi trích dẫn một dòng nhé.") };

  const checked = refs.slice(0, MAX_REFERENCES).map(parseReference);
  // 4 trích dẫn cùng lúc: đủ nhanh mà không dồn quá nhiều yêu cầu vào Crossref/OpenAlex
  const results = await mapLimit(checked, 4, (ref) => lookupReference(ref, locale));
  const outcome = summarize(results);
  after(() => logPaperCheckEvent("check", { kind: "list", result: outcome }));
  return { ok: true, results, skipped: Math.max(0, refs.length - MAX_REFERENCES), outcome };
}
