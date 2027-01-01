// Số liệu Paper Check (lượt kiểm tra, loại kết quả, 👍👎, chia sẻ) và email đăng ký nhận tin.
// Gói Hobby của Vercel không có sự kiện tuỳ chỉnh, nên số liệu này lưu trong Supabase.
import { requireAdmin } from "@/lib/admin";
import { VISIT_GROUPS, type VisitGroup } from "@/lib/check-visits";
import { formatDate } from "@/lib/format";
import { PC_COPY_EVENTS, PC_COPY_LABELS, PC_KIND_LABELS, PC_RESULT_LABELS } from "@/lib/paper-check/outcome";
import { summarizeStats, type PaperCheckStats, type StatRow } from "@/lib/paper-check/stats";
import { THESIS_USES, type ThesisUse } from "@/lib/thesis/use-count";

export default async function Stats() {
  const supabase = await requireAdmin();
  const [week, month, subs, recent, runs, thesis] = await Promise.all([
    supabase.rpc("paper_check_stats", { p_days: 7 }),
    supabase.rpc("paper_check_stats", { p_days: 30 }),
    supabase.from("subscribers").select("id", { count: "exact", head: true }).is("unsubscribed_at", null),
    supabase
      .from("subscribers")
      .select("email, source, created_at")
      .is("unsubscribed_at", null)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("check_run_counts").select("day, visit_group, n").gte("day", dayAgo(29)),
    supabase.from("thesis_use_counts").select("day, use, n").gte("day", dayAgo(29)),
  ]);

  if (week.error || month.error) {
    return (
      <div className="empty">
        Could not load the statistics. Has <code>supabase/migrations/007_paper_check_stats_subscribers.sql</code> been
        run in the Supabase SQL Editor?
      </div>
    );
  }

  const w = summarizeStats((week.data ?? []) as StatRow[]);
  const m = summarizeStats((month.data ?? []) as StatRow[]);

  return (
    <>
      <h1 className="ft">Stats</h1>
      <p className="meta">Paper Check usage. Only the kind of input and result is stored, never what people typed.</p>

      <h2 className="sub">Paper Check</h2>
      <table className="stats">
        <thead>
          <tr>
            <th scope="col"></th>
            <th scope="col">Last 7 days</th>
            <th scope="col">Last 30 days</th>
          </tr>
        </thead>
        <tbody>
          <Row label="Checks" a={w.checks} b={m.checks} />
          <Row label="👍 Helpful" a={w.helpful} b={m.helpful} />
          <Row label="👎 Not helpful" a={w.notHelpful} b={m.notHelpful} />
          <Row label="Shared" a={w.shares} b={m.shares} />
          {PC_COPY_EVENTS.map((e) => (
            <Row key={e} label={PC_COPY_LABELS[e]} a={w.copies[e]} b={m.copies[e]} />
          ))}
          {m.byKind.map((k) => (
            <Row
              key={k.kind}
              label={`Input: ${PC_KIND_LABELS[k.kind]}`}
              a={w.byKind.find((x) => x.kind === k.kind)?.checks ?? 0}
              b={k.checks}
            />
          ))}
        </tbody>
      </table>

      <h2 className="sub">Returning visitors</h2>
      {runs.error ? (
        <div className="empty">
          Not counted yet. Run <code>supabase/migrations/010_check_run_counts.sql</code> in the Supabase SQL Editor.
        </div>
      ) : (
        <ReturnTable rows={(runs.data ?? []) as RunRow[]} />
      )}

      <h2 className="sub">Thesis check</h2>
      {thesis.error ? (
        <div className="empty">
          Not counted yet. Run <code>supabase/migrations/012_thesis_use_counts.sql</code> in the Supabase SQL Editor.
        </div>
      ) : (
        <ThesisTable rows={(thesis.data ?? []) as ThesisRow[]} />
      )}

      <h2 className="sub">Results, last 30 days</h2>
      <ResultTable stats={m} />

      <h2 className="sub">Email sign-ups: {subs.count ?? 0}</h2>
      <p className="meta">
        Newest 50 below. To export all of them, open the <code>subscribers</code> table in Supabase (Table Editor) and
        choose Export to CSV.
      </p>
      {recent.data?.length ? (
        <table className="stats">
          <thead>
            <tr>
              <th scope="col">Email</th>
              <th scope="col">Form</th>
              <th scope="col">Signed up</th>
            </tr>
          </thead>
          <tbody>
            {recent.data.map((s) => (
              <tr key={s.email}>
                <td>{s.email}</td>
                <td>{s.source}</td>
                <td>{formatDate(s.created_at, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="empty">No sign-ups yet.</div>
      )}
    </>
  );
}

type RunRow = { day: string; visit_group: VisitGroup; n: number };

// Ngày theo UTC, giống cột "day" trong check_run_counts
function dayAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

const GROUP_LABELS: Record<VisitGroup, string> = { "1": "1st day", "2": "2nd day", "3+": "3rd day or later" };

function ReturnTable({ rows }: { rows: RunRow[] }) {
  const weekStart = dayAgo(6);
  const sum = (group: VisitGroup, from = "") =>
    rows.reduce((total, r) => (r.visit_group === group && r.day >= from ? total + r.n : total), 0);
  return (
    <>
      <table className="stats">
        <thead>
          <tr>
            <th scope="col">Pressed Check on their</th>
            <th scope="col">Last 7 days</th>
            <th scope="col">Last 30 days</th>
          </tr>
        </thead>
        <tbody>
          {VISIT_GROUPS.map((g) => (
            <Row key={g} label={GROUP_LABELS[g]} a={sum(g, weekStart)} b={sum(g)} />
          ))}
        </tbody>
      </table>
      <p className="meta">
        Each browser counts at most once a day. Examples are left out. To leave out your own browser, open{" "}
        <a href="/?me=1">the homepage with ?me=1</a> once in it.
      </p>
    </>
  );
}

type ThesisRow = { day: string; use: ThesisUse; n: number };

const USE_LABELS: Record<ThesisUse, string> = { file: "Checked a Word file", answer: "Finished a practice answer" };

function ThesisTable({ rows }: { rows: ThesisRow[] }) {
  const weekStart = dayAgo(6);
  const sum = (use: ThesisUse, from = "") => rows.reduce((total, r) => (r.use === use && r.day >= from ? total + r.n : total), 0);
  return (
    <>
      <table className="stats">
        <thead>
          <tr>
            <th scope="col">Browsers per day that</th>
            <th scope="col">Last 7 days</th>
            <th scope="col">Last 30 days</th>
          </tr>
        </thead>
        <tbody>
          {THESIS_USES.map((u) => (
            <Row key={u} label={USE_LABELS[u]} a={sum(u, weekStart)} b={sum(u)} />
          ))}
        </tbody>
      </table>
      <p className="meta">Each browser counts at most once a day per row. Browsers opened with ?me=1 are left out.</p>
    </>
  );
}

function Row({ label, a, b }: { label: string; a: number; b: number }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td>{a.toLocaleString("en-US")}</td>
      <td>{b.toLocaleString("en-US")}</td>
    </tr>
  );
}

function ResultTable({ stats }: { stats: PaperCheckStats }) {
  if (!stats.byResult.length) return <div className="empty">No checks recorded yet.</div>;
  return (
    <table className="stats">
      <thead>
        <tr>
          <th scope="col">Result</th>
          <th scope="col">Checks</th>
          <th scope="col">👍</th>
          <th scope="col">👎</th>
          <th scope="col">Shared</th>
        </tr>
      </thead>
      <tbody>
        {stats.byResult.map((r) => (
          <tr key={r.result}>
            <th scope="row">{PC_RESULT_LABELS[r.result]}</th>
            <td>{r.checks}</td>
            <td>{r.helpful}</td>
            <td>{r.notHelpful}</td>
            <td>{r.shares}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
