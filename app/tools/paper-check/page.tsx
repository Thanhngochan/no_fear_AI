// Paper Check: dán DOI hoặc tên bài báo, nhận báo cáo dễ hiểu về độ tin cậy.
// Dữ liệu lấy trên server từ Crossref (gồm Retraction Watch) và OpenAlex, xem lib/paper-check.
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { buildReport } from "@/lib/paper-check/analyze";
import { MAX_QUERY_LENGTH, parseDoi } from "@/lib/paper-check/doi";
import { fetchCrossrefWork, fetchOpenAlexWork, searchByTitle } from "@/lib/paper-check/sources";
import { CredibilityReport, Limits } from "@/components/CredibilityReport";

type Search = { q?: string | string[] };

const DESCRIPTION =
  "Paste a DOI or a paper title and get a plain-English report: retractions, peer review, the journal, citations and funding.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: "Paper Check",
    description: DESCRIPTION,
    // Trang kết quả không cần lên Google (tránh bot gọi API hàng loạt)
    robots: q ? { index: false, follow: false } : undefined,
  };
}

const EXAMPLES = [
  { q: "10.1038/nature14539", text: "A highly cited journal article" },
  { q: "10.1101/2020.04.14.20062463", text: "A preprint" },
  { q: "10.1016/S0140-6736(97)11096-0", text: "A retracted paper" },
];

export default async function PaperCheckPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  return (
    <div className="band wide pc">
      <Link className="back" href="/tools">
        ← Tools
      </Link>
      <h1 className="ft">Paper Check</h1>
      <p className="lead">
        Is this paper trustworthy? Paste a DOI (like <code>10.1038/nature14539</code>), a doi.org link or the paper&apos;s title.
        You get a quick, plain-English report on the warning signs, with sources.
      </p>
      <Form action="/tools/paper-check" className="pc-form">
        <label htmlFor="pc-q" className="sr-only">
          DOI or title
        </label>
        <input
          id="pc-q"
          name="q"
          className="search"
          defaultValue={q}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="DOI, doi.org link or paper title"
          required
          autoComplete="off"
        />
        <button className="btn" type="submit">
          Check paper
        </button>
      </Form>
      {q ? null : (
        <p className="meta pc-examples">
          <span>Try:</span>
          {EXAMPLES.map((e) => (
            <Link key={e.q} className="chip sm" href={`/tools/paper-check?q=${encodeURIComponent(e.q)}`}>
              {e.text}
            </Link>
          ))}
        </p>
      )}
      {q ? <Result q={q} /> : null}
      <Limits />
    </div>
  );
}

async function Result({ q }: { q: string }) {
  const doi = parseDoi(q);

  if (doi) {
    const [cr, oa] = await Promise.all([fetchCrossrefWork(doi), fetchOpenAlexWork(doi)]);
    const report = buildReport(doi, cr, oa);
    if (report) return <CredibilityReport report={report} />;
    if (cr.status === "error" || oa.status === "error") {
      return <div className="empty">The paper databases could not be reached right now. Please try again in a minute.</div>;
    }
    return (
      <div className="empty">
        No paper found for DOI <code>{doi}</code>. Check for typos, or search by title instead.
      </div>
    );
  }

  if (q.length < 10) {
    return <div className="empty">That is too short to search. Paste a DOI or the full title of the paper.</div>;
  }

  const found = await searchByTitle(q);
  if (found.status !== "ok") {
    return <div className="empty">The search could not be completed right now. Please try again in a minute.</div>;
  }
  if (!found.data.length) {
    return <div className="empty">No papers found with that title. Try copying the exact title, or use the DOI.</div>;
  }
  return (
    <section className="pc-hits">
      <h2 className="sub">Which paper did you mean?</h2>
      <p className="meta">Closest matches by title. Pick the one that matches the authors, journal and year.</p>
      <ul className="threads">
        {found.data.map((h) => (
          <li key={h.doi}>
            <Link href={`/tools/paper-check?q=${encodeURIComponent(h.doi)}`}>
              <h3>{h.title}</h3>
              <span className="count">Check →</span>
              <span className="meta">
                {[h.firstAuthor, h.journal, h.year].filter(Boolean).join(" · ")} · {h.doi}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
