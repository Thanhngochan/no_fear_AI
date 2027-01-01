// Paper Check: dán DOI hoặc tên bài báo, nhận báo cáo dễ hiểu về các dấu hiệu cần chú ý.
// Dữ liệu lấy trên server từ Crossref (gồm Retraction Watch) và OpenAlex, xem lib/paper-check.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMeta } from "@/lib/seo";
import Link from "@/components/SiteLink";
import { after } from "next/server";
import { env } from "@/lib/env";
import { localePath, translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";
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

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const { q } = await searchParams;
  const locale = await getLocale();
  const t = translator(locale);
  return {
    ...pageMeta({
      locale,
      title: t("Paper Check: was this paper retracted or peer reviewed?", "Kiểm tra bài nghiên cứu: bài có bị rút lại không, đã bình duyệt chưa?"),
      description: t(
        "Paste a DOI or a paper title and get a plain-English report: retractions, peer review, the journal, citations and funding.",
        "Dán DOI hoặc tên bài để nhận báo cáo dễ hiểu: bài có bị rút lại không, đã bình duyệt chưa, tạp chí nào, trích dẫn và tài trợ ra sao.",
      ),
      path: "/tools/paper-check",
    }),
    // Trang kết quả không cần lên Google (tránh bot gọi API hàng loạt)
    robots: q ? { index: false, follow: false } : undefined,
  };
}

export default async function PaperCheckPage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = await getT();
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  return (
    <div className="band wide pc">
      <Link className="back" href="/">
        ← {t("Home", "Trang chủ")}
      </Link>
      <h1 className="ft">{t("Paper Check", "Kiểm tra bài nghiên cứu")}</h1>
      <p className="lead">
        {t(
          "Does this paper have any warning signs? See if it was retracted, if it was peer reviewed, and what journal it's in. This doesn't tell you whether its findings are right.",
          "Bài này có dấu hiệu gì cần chú ý không? Xem bài có bị rút lại không, đã bình duyệt chưa, đăng ở tạp chí nào. Công cụ không kết luận nội dung bài đúng hay sai.",
        )}
      </p>
      {/* Điện thoại: ô nhập lên trước, phần giải thích mã DOI xuống dưới (.pc-top) */}
      <div className="pc-top">
        <p className="lead pc-ids">
          {t(
            <>
              Paste a DOI (Digital Object Identifier, a paper&apos;s permanent ID, like{" "}
              <code>10.1038/nature14539</code>), a doi.org link, an arXiv ID (like <code>arXiv:1706.03762</code>), a
              PubMed ID (PMID) or the paper&apos;s title. You get a quick, plain-English report on the warning signs, with
              sources.
            </>,
            <>
              Dán DOI (Digital Object Identifier, mã định danh cố định của bài, ví dụ <code>10.1038/nature14539</code>),
              link doi.org, mã arXiv (ví dụ{" "}
              <code>arXiv:1706.03762</code>), mã PubMed (PMID) hoặc tên bài. Bạn sẽ nhận một báo cáo ngắn, dễ hiểu về các
              dấu hiệu cần chú ý, có ghi nguồn.
            </>,
          )}
        </p>
        <PaperCheckForm defaultValue={q} showExamples={!q} />
      </div>
      {q ? null : (
        <p className="meta">
          <span>
            {t("Checking a whole reference list? Use", "Cần kiểm tra cả danh mục tài liệu tham khảo? Dùng")}{" "}
            <Link href="/tools/reference-check">{t("Reference Check", "Kiểm tra trích dẫn")}</Link>.
          </span>
        </p>
      )}
      {q ? <Result q={q} /> : null}
      <Limits />
      <NewsletterForm source="paper-check" />
    </div>
  );
}

async function Result({ q }: { q: string }) {
  const t = await getT();
  const id = parsePaperId(q);

  if (id?.kind === "pmid") {
    // PubMed không có trong Crossref: hỏi OpenAlex DOI của bài này rồi kiểm tra như bình thường
    const byPmid = await fetchOpenAlexByPmid(id.pmid);
    if (byPmid.status === "error") return <Unreachable kind="pmid" />;
    const doi = byPmid.status === "ok" ? bareDoi(byPmid.data.doi) : undefined;
    const pubmed = (
      <a href={pubmedUrl(id.pmid)} target="_blank" rel="noopener noreferrer">
        {t(`Open PMID ${id.pmid} on PubMed`, `Mở PMID ${id.pmid} trên PubMed`)}
      </a>
    );
    if (!doi) {
      return (
        <Tracked outcome={{ kind: "pmid", result: "not_found" }} q={q}>
          <div className="empty">
            {byPmid.status === "ok"
              ? t(
                  "This PubMed record has no DOI in the open databases, so Paper Check cannot run its checks on it.",
                  "Bản ghi PubMed này không có DOI trong các cơ sở dữ liệu mở, nên công cụ không kiểm tra được.",
                )
              : t(
                  `No paper found for PMID ${id.pmid}. Check the number for typos.`,
                  `Không tìm thấy bài nào có PMID ${id.pmid}. Bạn xem có gõ nhầm số không.`,
                )}{" "}
            {pubmed} {t("to see the record there.", "để xem bản ghi ở đó.")}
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
            {t(`PubMed ID ${id.pmid} was looked up as DOI`, `Mã PubMed ${id.pmid} được tra bằng DOI`)} <code>{doi}</code>. {pubmed}.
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
        note={
          <>
            {link} {t("was looked up as its arXiv DOI.", "được tra bằng DOI của arXiv.")}
          </>
        }
        notFound={
          t(
            <>
              No paper found for {link} in the open databases. Open the link to check that the ID is right. If this
              reference came from an AI chatbot, the ID may be made up. You can also search by the paper&apos;s title.
            </>,
            <>
              Không tìm thấy bài nào cho {link} trong các cơ sở dữ liệu mở. Bạn mở link để xem mã có đúng không. Nếu
              trích dẫn này do chatbot AI viết, mã có thể không có thật. Bạn cũng có thể tìm theo tên bài.
            </>,
          )
        }
      />
    );
  }

  if (id) return <DoiResult q={q} kind="doi" doi={id.doi} />;

  if (q.length < 10) {
    after(() => logPaperCheckEvent("check", { kind: "title", result: "too_short" }));
    return (
      <div className="empty">
        {t(
          "That is too short to search. Paste a DOI, an arXiv ID or the full title of the paper.",
          "Ngắn quá nên chưa tìm được. Bạn dán DOI, mã arXiv hoặc tên đầy đủ của bài nhé.",
        )}
      </div>
    );
  }

  const found = await searchByTitle(q);
  if (found.status !== "ok") {
    after(() => logPaperCheckEvent("check", { kind: "title", result: "error" }));
    return (
      <div className="empty">
        {t(
          "The search could not be completed right now. Please try again in a minute.",
          "Lúc này chưa tìm được. Bạn thử lại sau một phút nhé.",
        )}
      </div>
    );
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
              <h2>{t("No paper with this title was found.", "Không tìm thấy bài nào mang tên này.")}</h2>
              <p>
                {t(
                  "It may not exist: AI chatbots sometimes make up references that look real.",
                  "Có thể bài không tồn tại: chatbot AI đôi khi tạo ra trích dẫn trông như thật.",
                )}
              </p>
              <ul>
                <li>
                  {t(
                    "Check the spelling, or copy the title straight from where you saw it.",
                    "Xem lại chính tả, hoặc sao chép nguyên tên bài từ nơi bạn thấy.",
                  )}
                </li>
                <li>
                  {t(
                    "If you have the DOI, paste that instead. It is the most reliable way to find a paper.",
                    "Có DOI thì dán DOI. Đó là cách tìm bài chắc chắn nhất.",
                  )}
                </li>
                <li>
                  {t(
                    "Paper Check searches Crossref and OpenAlex. They cover most journal articles and preprints, but not every book, thesis or report, so a missing result is a warning sign, not final proof.",
                    "Công cụ này tìm trong Crossref và OpenAlex. Hai nơi này có phần lớn bài tạp chí và preprint, nhưng không có đủ mọi sách, luận văn hay báo cáo, nên không tìm thấy là dấu hiệu cảnh báo chứ chưa phải bằng chứng cuối cùng.",
                  )}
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
              <h2>{t("No exact title match.", "Không có bài nào trùng hẳn tên.")}</h2>
              <p>
                {t(
                  "The papers below have similar titles. Check that the authors, journal and year match your reference before you rely on it. If the reference came from an AI chatbot, it may be made up.",
                  "Các bài dưới đây có tên gần giống. Bạn so tác giả, tạp chí và năm với trích dẫn của mình trước khi dùng. Nếu trích dẫn do chatbot AI viết, nó có thể không có thật.",
                )}
              </p>
            </div>
          </section>
        ) : null}

        {similar.length ? (
          <>
            <h2 className="sub">{level === "match" ? t("Which paper did you mean?", "Bạn đang tìm bài nào?") : t("Similar titles", "Tên gần giống")}</h2>
            <p className="meta">{t("Pick the one that matches the authors, journal and year.", "Chọn bài khớp tác giả, tạp chí và năm.")}</p>
            <HitList hits={similar} />
          </>
        ) : null}

        {unrelated.length ? (
          <details className="pc-unrelated">
            <summary>
              {similar.length
                ? t("Other search results", "Kết quả khác")
                : t("Show the closest search results anyway", "Vẫn xem các kết quả gần nhất")}{" "}
              ({unrelated.length}, {t("titles don't match", "tên không khớp")})
            </summary>
            <HitList hits={unrelated} />
          </details>
        ) : null}
      </section>
    </Tracked>
  );
}

// Ghi một lượt kiểm tra (sau khi trang đã gửi đi, không làm chậm trang) và hiện nút 👍👎 + chia sẻ.
async function Tracked({
  outcome,
  q,
  shareTitle,
  children,
}: {
  outcome: PcOutcome;
  q: string;
  shareTitle?: string;
  children: ReactNode;
}) {
  after(() => logPaperCheckEvent("check", outcome));
  const locale = await getLocale();
  return (
    <>
      {children}
      <PaperCheckActions
        outcome={outcome}
        shareTitle={shareTitle ?? (locale === "vi" ? "Kết quả kiểm tra bài nghiên cứu" : "Paper Check result")}
        shareUrl={`${env.siteUrl}${localePath(locale, "/tools/paper-check")}?q=${encodeURIComponent(q)}`}
      />
    </>
  );
}

async function Unreachable({ kind }: { kind: PcInputKind }) {
  const t = await getT();
  after(() => logPaperCheckEvent("check", { kind, result: "error" }));
  return (
    <div className="empty">
      {t(
        "The paper databases could not be reached right now. Please try again in a minute.",
        "Lúc này chưa kết nối được với các cơ sở dữ liệu bài nghiên cứu. Bạn thử lại sau một phút nhé.",
      )}
    </div>
  );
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
  const locale = await getLocale();
  const t = translator(locale);
  const [cr, oa] = await Promise.all([fetchCrossrefWork(doi), knownOa ?? fetchOpenAlexWork(doi)]);

  // OpenAlex gộp bản arXiv với bản đã xuất bản: khi tra DOI arXiv mà nhận về bản ghi có DOI khác,
  // kiểm tra bản đã xuất bản (dữ liệu tạp chí, trích dẫn là của bản đó) và nói rõ điều này.
  const oaDoi = oa.status === "ok" ? bareDoi(oa.data.doi) : undefined;
  if (doi.startsWith("10.48550/arxiv.") && oaDoi && oaDoi !== doi && cr.status !== "ok") {
    const published: Fetched<CrossrefWork> = await fetchCrossrefWork(oaDoi);
    const report = buildReport(oaDoi, published, oa, { locale });
    if (report) {
      return (
        <Tracked outcome={reportOutcome(kind, report)} q={report.doi} shareTitle={`${t("Paper Check", "Kiểm tra bài nghiên cứu")}: ${report.paper.title}`}>
          <CredibilityReport
            report={report}
            note={
              <>
                {note}{" "}
                {t(
                  "This preprint also has a published version, so the report below is for that version",
                  "Preprint này đã có bản được đăng, nên báo cáo dưới đây là của bản đó",
                )}{" "}
                (DOI <code>{oaDoi}</code>).
              </>
            }
          />
        </Tracked>
      );
    }
  }

  const report = buildReport(doi, cr, oa, { locale });
  if (report) {
    return (
      <Tracked outcome={reportOutcome(kind, report)} q={report.doi} shareTitle={`${t("Paper Check", "Kiểm tra bài nghiên cứu")}: ${report.paper.title}`}>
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
            {t("No paper found for DOI", "Không tìm thấy bài nào có DOI")} <code>{doi}</code>.{" "}
            {t(
              "Check for typos, or search by title instead. If this DOI came from an AI chatbot, it may be made up.",
              "Bạn xem có gõ nhầm không, hoặc tìm theo tên bài. Nếu DOI này do chatbot AI đưa, nó có thể không có thật.",
            )}
          </>
        )}
      </div>
    </Tracked>
  );
}

function reportOutcome(kind: PcInputKind, report: Report): PcOutcome {
  return { kind, result: report.noticeFor ? "notice" : report.overall.level };
}

async function HitList({ hits }: { hits: SearchHit[] }) {
  const t = await getT();
  return (
    <ul className="threads">
      {hits.map((h) => (
        <li key={h.doi}>
          <Link href={`/tools/paper-check?q=${encodeURIComponent(h.doi)}`}>
            <h3>{h.title}</h3>
            <span className="count">{t("Check", "Kiểm tra")} →</span>
            <span className="meta">
              {[h.firstAuthor, h.journal, h.year].filter(Boolean).join(" · ")} · {h.doi}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
