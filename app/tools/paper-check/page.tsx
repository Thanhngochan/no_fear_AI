// Paper Check: dán DOI hoặc tên bài báo, nhận báo cáo dễ hiểu về độ tin cậy.
// Dữ liệu lấy trên server từ Crossref (gồm Retraction Watch) và OpenAlex, xem lib/paper-check.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { after } from "next/server";
import { env } from "@/lib/env";
import { logPaperCheckEvent } from "@/lib/paper-check/events";
import type { PcInputKind, PcOutcome } from "@/lib/paper-check/outcome";
import { PaperCheckActions } from "@/components/PaperCheckActions";
import { NewsletterForm } from "@/components/NewsletterForm";
import { buildReport, type Report } from "@/lib/paper-check/analyze";
import { MAX_QUERY_LENGTH } from "@/lib/paper-check/doi";
import { arxivUrl, parsePaperId, pubmedUrl } from "@/lib/paper-check/ids";
import {
  bareDoi,
  fetchCrossrefWork,
  fetchOpenAlexByPmid,
  fetchOpenAlexWork,
  searchByTitle,
  type CrossrefWork,
  type Fetched,
  type OpenAlexWork,
  type SearchHit,
} from "@/lib/paper-check/sources";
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
        Is this paper trustworthy? Paste a DOI (like <code>10.1038/nature14539</code>), a doi.org link, an arXiv ID (like{" "}
        <code>arXiv:1706.03762</code>), a PubMed ID (PMID) or the paper&apos;s title.
        You get a quick, plain-English report on the warning signs, with sources.
      </p>
      <PaperCheckForm defaultValue={q} showExamples={!q} />
      {q ? null : (
        <p className="meta">
          Checking a whole reference list? Use <Link href="/tools/reference-check">Reference Check</Link>.
        </p>
      )}
      {q ? <Result q={q} /> : null}
      <Limits />
      <NewsletterForm source="paper-check" />
    </div>
  );
}

const UNREACHABLE = "The paper databases could not be reached right now. Please try again in a minute.";

async function Result({ q }: { q: string }) {
  const id = parsePaperId(q);

  if (id?.kind === "pmid") {
    // PubMed không có trong Crossref: hỏi OpenAlex DOI của bài này rồi kiểm tra như bình thường
    const byPmid = await fetchOpenAlexByPmid(id.pmid);
    if (byPmid.status === "error") return <Unreachable kind="pmid" />;
    const doi = byPmid.status === "ok" ? bareDoi(byPmid.data.doi) : undefined;
    const pubmed = (
      <a href={pubmedUrl(id.pmid)} target="_blank" rel="noopener noreferrer">
        Open PMID {id.pmid} on PubMed
      </a>
    );
    if (!doi) {
      return (
        <Tracked outcome={{ kind: "pmid", result: "not_found" }} q={q}>
          <div className="empty">
            {byPmid.status === "ok"
              ? "This PubMed record has no DOI in the open databases, so Paper Check cannot run its checks on it."
              : `No paper found for PMID ${id.pmid}. Check the number for typos.`}{" "}
            {pubmed} to see the record there.
          </div>
        </Tracked>
      );
    }
    return (
      <DoiResult
        q={q}
        kind="pmid"
        doi={doi}
        oa={byPmid}
        note={
          <>
            PubMed ID {id.pmid} was looked up as DOI <code>{doi}</code>. {pubmed}.
          </>
        }
      />
    );
  }

  if (id?.kind === "arxiv") {
    const link = (
      <a href={arxivUrl(id.arxivId)} target="_blank" rel="noopener noreferrer">
        arXiv:{id.arxivId}
      </a>
    );
    return (
      <DoiResult
        q={q}
        kind="arxiv"
        doi={id.doi}
        note={<>{link} was looked up as its arXiv DOI.</>}
        notFound={
          <>
            No paper found for {link} in the open databases. Open the link to check that the ID is right. If this
            reference came from an AI chatbot, the ID may be made up. You can also search by the paper&apos;s title.
          </>
        }
      />
    );
  }

  if (id) return <DoiResult q={q} kind="doi" doi={id.doi} />;

  if (q.length < 10) {
    after(() => logPaperCheckEvent("check", { kind: "title", result: "too_short" }));
    return <div className="empty">That is too short to search. Paste a DOI, an arXiv ID or the full title of the paper.</div>;
  }

  const found = await searchByTitle(q);
  if (found.status !== "ok") {
    after(() => logPaperCheckEvent("check", { kind: "title", result: "error" }));
    return <div className="empty">The search could not be completed right now. Please try again in a minute.</div>;
  }
  // Chấm độ giống giữa tên đã nhập và tên từng bài tìm được (lib/paper-check/match.ts)
  const { ranked, level } = rankByTitle(q, found.data);
  const similar = ranked.filter((r) => r.score >= CLOSE_THRESHOLD).map((r) => r.hit);
  const unrelated = ranked.filter((r) => r.score < CLOSE_THRESHOLD).map((r) => r.hit);

  return (
    <Tracked outcome={{ kind: "title", result: `title_${level}` }} q={q}>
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
    </Tracked>
  );
}

// Ghi một lượt kiểm tra (sau khi trang đã gửi đi, không làm chậm trang) và hiện nút 👍👎 + chia sẻ.
function Tracked({
  outcome,
  q,
  shareTitle = "Paper Check result",
  children,
}: {
  outcome: PcOutcome;
  q: string;
  shareTitle?: string;
  children: ReactNode;
}) {
  after(() => logPaperCheckEvent("check", outcome));
  return (
    <>
      {children}
      <PaperCheckActions
        outcome={outcome}
        shareTitle={shareTitle}
        shareUrl={`${env.siteUrl}/tools/paper-check?q=${encodeURIComponent(q)}`}
      />
    </>
  );
}

function Unreachable({ kind }: { kind: PcInputKind }) {
  after(() => logPaperCheckEvent("check", { kind, result: "error" }));
  return <div className="empty">{UNREACHABLE}</div>;
}

// Kiểm tra một DOI. oa: bản ghi OpenAlex đã có sẵn (ví dụ tra từ PMID) để khỏi gọi lại.
async function DoiResult({
  q,
  kind,
  doi,
  oa: knownOa,
  note,
  notFound,
}: {
  q: string;
  kind: PcInputKind;
  doi: string;
  oa?: Fetched<OpenAlexWork>;
  note?: ReactNode;
  notFound?: ReactNode;
}) {
  const [cr, oa] = await Promise.all([fetchCrossrefWork(doi), knownOa ?? fetchOpenAlexWork(doi)]);

  // OpenAlex gộp bản arXiv với bản đã xuất bản: khi tra DOI arXiv mà nhận về bản ghi có DOI khác,
  // kiểm tra bản đã xuất bản (dữ liệu tạp chí, trích dẫn là của bản đó) và nói rõ điều này.
  const oaDoi = oa.status === "ok" ? bareDoi(oa.data.doi) : undefined;
  if (doi.startsWith("10.48550/arxiv.") && oaDoi && oaDoi !== doi && cr.status !== "ok") {
    const published: Fetched<CrossrefWork> = await fetchCrossrefWork(oaDoi);
    const report = buildReport(oaDoi, published, oa);
    if (report) {
      return (
        <Tracked outcome={reportOutcome(kind, report)} q={report.doi} shareTitle={`Paper Check: ${report.paper.title}`}>
          <CredibilityReport
            report={report}
            note={
              <>
                {note} This preprint also has a published version, so the report below is for that version (DOI{" "}
                <code>{oaDoi}</code>).
              </>
            }
          />
        </Tracked>
      );
    }
  }

  const report = buildReport(doi, cr, oa);
  if (report) {
    return (
      <Tracked outcome={reportOutcome(kind, report)} q={report.doi} shareTitle={`Paper Check: ${report.paper.title}`}>
        <CredibilityReport report={report} note={note} />
      </Tracked>
    );
  }
  if (cr.status === "error" || oa.status === "error") return <Unreachable kind={kind} />;
  return (
    <Tracked outcome={{ kind, result: "not_found" }} q={q}>
      <div className="empty">
        {notFound ?? (
          <>
            No paper found for DOI <code>{doi}</code>. Check for typos, or search by title instead. If this DOI came
            from an AI chatbot, it may be made up.
          </>
        )}
      </div>
    </Tracked>
  );
}

function reportOutcome(kind: PcInputKind, report: Report): PcOutcome {
  return { kind, result: report.noticeFor ? "notice" : report.overall.level };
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
