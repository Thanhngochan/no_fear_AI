// Gom các dòng từ hàm SQL paper_check_stats() thành số liệu cho trang /admin/stats.
// Hàm thuần, không gọi database, để test được.
import { PC_COPY_EVENTS, PC_INPUT_KINDS, PC_RESULTS, type PcCopyEvent, type PcInputKind, type PcResult } from "./outcome";

export type StatRow = { event: string; input_kind: string; result: string; n: number | string };

export type ResultStats = { result: PcResult; checks: number; helpful: number; notHelpful: number; shares: number };

export type PaperCheckStats = {
  checks: number;
  helpful: number;
  notHelpful: number;
  shares: number;
  copies: Record<PcCopyEvent, number>;
  byKind: { kind: PcInputKind; checks: number }[];
  byResult: ResultStats[];
};

export function summarizeStats(rows: StatRow[]): PaperCheckStats {
  const byKind = new Map<PcInputKind, number>(PC_INPUT_KINDS.map((k) => [k, 0]));
  const byResult = new Map<PcResult, ResultStats>(
    PC_RESULTS.map((r) => [r, { result: r, checks: 0, helpful: 0, notHelpful: 0, shares: 0 }]),
  );
  const copies: Record<PcCopyEvent, number> = { copy_apa: 0, copy_mla: 0, copy_harvard: 0, copy_harvard_one: 0 };
  const total = { checks: 0, helpful: 0, notHelpful: 0, shares: 0 };

  for (const row of rows) {
    const n = Number(row.n) || 0;
    const r = byResult.get(row.result as PcResult);
    if (!r) continue;
    if (row.event === "check") {
      r.checks += n;
      total.checks += n;
      const kind = row.input_kind as PcInputKind;
      if (byKind.has(kind)) byKind.set(kind, byKind.get(kind)! + n);
    } else if (row.event === "helpful") {
      r.helpful += n;
      total.helpful += n;
    } else if (row.event === "not_helpful") {
      r.notHelpful += n;
      total.notHelpful += n;
    } else if (row.event === "share") {
      r.shares += n;
      total.shares += n;
    } else if ((PC_COPY_EVENTS as readonly string[]).includes(row.event)) {
      copies[row.event as PcCopyEvent] += n;
    }
  }

  return {
    ...total,
    copies,
    byKind: [...byKind].map(([kind, checks]) => ({ kind, checks })),
    // Bỏ các loại kết quả chưa xảy ra lần nào
    byResult: [...byResult.values()].filter((r) => r.checks || r.helpful || r.notHelpful || r.shares),
  };
}
