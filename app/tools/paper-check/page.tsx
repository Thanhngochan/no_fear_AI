// Paper Check: dán DOI hoặc tên bài báo, nhận báo cáo dễ hiểu về độ tin cậy.
// Dữ liệu lấy trên server từ Crossref (gồm Retraction Watch) và OpenAlex, xem lib/paper-check.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { buildReport } from "@/lib/paper-check/analyze";
import { MAX_QUERY_LENGTH, parseDoi } from "@/lib/paper-check/doi";
import { fetchCrossrefWork, fetchOpenAlexWork, searchByTitle, type SearchHit } from "@/lib/paper-check/sources";
import { CLOSE_THRESHOLD, rankByTitle } from "@/lib/paper-check/match";
import { CredibilityReport, Limits } from "@/components/CredibilityReport";
import { PaperCheckForm } from "@/components/PaperCheckForm";

type Search = { q?: string | string[] };

const DESCRIPTION =
  "Paste a DOI or a paper title and get a plain-English report: retractions, peer review, the journal, citations and funding.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    ...pageMeta({ title: "Paper Check: is this study real?", description: DESCRIPTION, path: "/tools/paper-check" }),
    // Trang kết quả không cần lên Google (tránh bot gọi API hàng loạt)
    robots: q ? { index: false, follow: false } : undefined,
  };
}

export default async function PaperCheckPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  return (
    <div className="band wide pc">
      <Link className="back" href="/">
        ← Home
      </Link>
      <h1 className="ft">Paper Check</h1>
      <p className="lead">
        Is this paper trustworthy? Paste a DOI (like <code>10.1038/nature14539</code>), a doi.org link or the paper&apos;s title.
        You get a quick, plain-English report on the warning signs, with sources.
      </p>
      <PaperCheckForm defaultValue={q} showExamples={!q} />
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
        No paper found for DOI <code>{doi}</code>. Check for typos, or search by title instead. If this DOI came from an
        AI chatbot, it may be made up.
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
  // Chấm độ giống giữa tên đã nhập và tên từng bài tìm được (lib/paper-check/match.ts)
  const { ranked, level } = rankByTitle(q, found.data);
  const similar = ranked.filter((r) => r.score >= CLOSE_THRESHOLD).map((r) => r.hit);
  const unrelated = ranked.filter((r) => r.score < CLOSE_THRESHOLD).map((r) => r.hit);

  return (
    <section className="pc-hits">
      {level === "none" ? (
        <section className="pc-overall lv-red" aria-live="polite">
          <span className="pc-icon" aria-hidden="true">
            ✕
          </span>
          <div>
            <h2>No paper with this title was found.</h2>
            <p>It may not exist: AI chatbots sometimes make up references that look real.</p>
            <ul>
              <li>Check the spelling, or copy the title straight from where you saw it.</li>
              <li>If you have the DOI, paste that instead. It is the most reliable way to find a paper.</li>
              <li>
                Paper Check searches Crossref and OpenAlex. They cover most journal articles and preprints, but not
                every book, thesis or report, so a missing result is a warning sign, not final proof.
              </li>
            </ul>
          </div>
        </section>
      ) : level === "close" ? (
        <section className="pc-overall lv-caution" aria-live="polite">
          <span className="pc-icon" aria-hidden="true">
            !
          </span>
          <div>
            <h2>No exact title match.</h2>
            <p>
              The papers below have similar titles. Check that the authors, journal and year match your reference
              before you rely on it. If the reference came from an AI chatbot, it may be made up.
            </p>
          </div>
        </section>
      ) : null}

      {similar.length ? (
        <>
          <h2 className="sub">{level === "match" ? "Which paper did you mean?" : "Similar titles"}</h2>
          <p className="meta">Pick the one that matches the authors, journal and year.</p>
          <HitList hits={similar} />
        </>
      ) : null}

      {unrelated.length ? (
        <details className="pc-unrelated">
          <summary>
            {similar.length ? "Other search results" : "Show the closest search results anyway"} ({unrelated.length}, titles
            don&apos;t match)
          </summary>
          <HitList hits={unrelated} />
        </details>
      ) : null}
    </section>
  );
}

function HitList({ hits }: { hits: SearchHit[] }) {
  return (
    <ul className="threads">
      {hits.map((h) => (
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
  );
}
