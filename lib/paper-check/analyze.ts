// Biến dữ liệu thô từ Crossref + OpenAlex thành một báo cáo dễ đọc.
// Hàm thuần (không gọi mạng) để dễ kiểm tra bằng dữ liệu mẫu.
// Nguyên tắc: chỉ nói điều dữ liệu cho thấy, ghi rõ nguồn, và nói rõ khi không biết.
import { cleanText, venueCase } from "./text";
import type { CrossrefUpdate, CrossrefWork, DateParts, Fetched, OpenAlexWork } from "./sources";

export type Level = "red" | "caution" | "good" | "info" | "unknown";

export type Signal = {
  key: string;
  label: string; // tên nhóm tín hiệu, ví dụ "Retractions & corrections"
  level: Level;
  title: string; // một câu kết luận ngắn
  details: string[]; // giải thích bằng ngôn ngữ thường
  links?: { href: string; text: string }[];
  source: string; // dữ liệu lấy từ đâu
};

export type Report = {
  doi: string;
  paper: {
    title: string;
    authors: string;
    venue?: string;
    publisher?: string;
    year?: number;
    type: string;
    url: string;
  };
  overall: { level: "red" | "caution" | "clear"; headline: string; reasons: string[] };
  signals: Signal[];
  unavailable: string[]; // nguồn không gọi được lần này
  noticeFor?: string; // DOI này là thông báo (rút bài/đính chính) của một bài khác
};

// ---------- Hàm phụ ----------

function yearOf(d?: DateParts): number | undefined {
  const y = d?.["date-parts"]?.[0]?.[0];
  return typeof y === "number" ? y : undefined;
}

function dateOf(d?: DateParts): string | undefined {
  const p = d?.["date-parts"]?.[0];
  if (!p || typeof p[0] !== "number") return undefined;
  const [y, m, day] = p;
  if (!m) return String(y);
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
  return day ? `${day} ${month} ${y}` : `${month} ${y}`;
}

function doiUrl(doi: string) {
  return `https://doi.org/${doi}`;
}

function plural(n: number, word: string) {
  return `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
}

function normType(t?: string) {
  return (t ?? "").toLowerCase().replace(/[\s-]+/g, "_");
}

const UPDATE_NAMES: Record<string, string> = {
  retraction: "Retraction",
  partial_retraction: "Partial retraction",
  withdrawal: "Withdrawal",
  removal: "Removal",
  expression_of_concern: "Expression of concern",
  correction: "Correction",
  erratum: "Erratum (correction)",
  corrigendum: "Corrigendum (correction)",
  addendum: "Addendum",
  clarification: "Clarification",
  reinstatement: "Reinstatement",
  new_version: "New version",
  new_edition: "New edition",
};

const RED_UPDATES = new Set(["retraction", "withdrawal", "removal"]);
const CAUTION_UPDATES = new Set(["expression_of_concern", "partial_retraction"]);

type Notice = { type: string; name: string; date?: string; doi?: string; sources: string[]; sortKey: number };

function collectNotices(updates: CrossrefUpdate[] | undefined): Notice[] {
  const byKey = new Map<string, Notice>();
  for (const u of updates ?? []) {
    const type = normType(u.type);
    if (!type) continue;
    const key = `${type}|${(u.DOI ?? "").toLowerCase()}`;
    const src = u.source === "retraction-watch" ? "Retraction Watch" : u.source === "publisher" ? "publisher" : u.source ?? "Crossref";
    const p = u.updated?.["date-parts"]?.[0] ?? [];
    const sortKey = (p[0] ?? 0) * 10000 + (p[1] ?? 0) * 100 + (p[2] ?? 0);
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.sources.includes(src)) existing.sources.push(src);
      continue;
    }
    byKey.set(key, {
      type,
      name: UPDATE_NAMES[type] ?? (cleanText(u.label) || type),
      date: dateOf(u.updated),
      doi: u.DOI?.toLowerCase(),
      sources: [src],
      sortKey,
    });
  }
  return [...byKey.values()].sort((a, b) => a.sortKey - b.sortKey);
}

function relationDois(w: CrossrefWork | undefined, name: string): string[] {
  return (w?.relation?.[name] ?? [])
    .filter((r) => (r["id-type"] ?? "doi") === "doi" && r.id)
    .map((r) => r.id!.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase());
}

const CROSSREF_TYPES: Record<string, string> = {
  "journal-article": "Journal article",
  "proceedings-article": "Conference paper",
  "posted-content": "Posted content (often a preprint)",
  "book-chapter": "Book chapter",
  book: "Book",
  monograph: "Book",
  "edited-book": "Book",
  dataset: "Dataset",
  report: "Report",
  dissertation: "Thesis or dissertation",
  "peer-review": "Peer-review report",
};

const OPENALEX_TYPES: Record<string, string> = {
  article: "Article",
  preprint: "Preprint",
  "conference-paper": "Conference paper",
  review: "Review article",
  "book-chapter": "Book chapter",
  book: "Book",
  dataset: "Dataset",
  dissertation: "Thesis or dissertation",
  editorial: "Editorial",
  letter: "Letter",
  erratum: "Correction notice",
  retraction: "Retraction notice",
  report: "Report",
};

// ---------- Báo cáo ----------

export function buildReport(
  doi: string,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  now: Date = new Date(),
): Report | null {
  const c = cr.status === "ok" ? cr.data : undefined;
  const oaAny = oa.status === "ok" ? oa.data : undefined;
  // OpenAlex gộp preprint với bản đã xuất bản thành một bản ghi. Khi DOI của bản ghi khác DOI
  // người dùng hỏi, dữ liệu tạp chí/trích dẫn là của bài khác, nên chỉ dùng Crossref cho bài này.
  const oaDoi = oaAny?.doi?.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase();
  const crossrefPreprint = c?.type === "posted-content" || c?.subtype === "preprint";
  const merged = Boolean(crossrefPreprint && oaDoi && oaDoi !== doi);
  const o = merged ? undefined : oaAny;
  if (!c && !o) return null;

  // DOI của arXiv do DataCite cấp, không phải Crossref, nên Crossref không có bản ghi là bình thường
  const isArxiv = doi.startsWith("10.48550/arxiv.");
  const noCrossref = isArxiv
    ? "This is an arXiv DOI. arXiv registers its DOIs with DataCite, not Crossref, so Crossref's retraction data (including Retraction Watch) does not cover it. arXiv marks withdrawn papers on the paper's own page."
    : "Crossref has no record of this DOI (or could not be reached), so notices from Retraction Watch could not be checked.";

  const unavailable: string[] = [];
  if (cr.status === "error") unavailable.push("Crossref");
  if (oa.status === "error") unavailable.push("OpenAlex");

  const source = o?.primary_location?.source ?? undefined;
  const title = cleanText(c?.title?.[0]) || cleanText(o?.display_name) || "Untitled";
  const year = yearOf(c?.published) ?? yearOf(c?.issued) ?? o?.publication_year ?? undefined;
  const venue =
    cleanText(c?.["container-title"]?.[0]) ||
    venueCase(cleanText(source?.display_name)) ||
    cleanText(c?.institution?.[0]?.name) ||
    undefined;
  const publisher = cleanText(c?.publisher) || cleanText(source?.host_organization_name) || undefined;
  const typeLabel =
    (crossrefPreprint && "Preprint") ||
    (o?.type && OPENALEX_TYPES[o.type]) || (c?.type && CROSSREF_TYPES[c.type]) || cleanText(c?.type ?? o?.type) || "Unknown type";

  const crossrefNames = (c?.author ?? []).map((a) => cleanText(a.family ? `${a.given ?? ""} ${a.family}` : a.name)).filter(Boolean);
  // Bài không có trong Crossref (ví dụ arXiv): lấy tên tác giả từ OpenAlex
  const names = crossrefNames.length
    ? crossrefNames
    : (o?.authorships ?? []).map((a) => cleanText(a.author?.display_name)).filter(Boolean);
  const authors = names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : names.join(", ");

  const signals: Signal[] = [];
  const red: string[] = [];
  const caution: string[] = [];

  // 1. Rút bài, đính chính, bày tỏ quan ngại
  const notices = collectNotices(c?.["updated-by"]);
  const lastRed = [...notices].reverse().find((n) => RED_UPDATES.has(n.type));
  const reinstated = lastRed && notices.some((n) => n.type === "reinstatement" && n.sortKey > lastRed.sortKey);
  const titleSaysRetracted = /^\s*(retracted|withdrawn)\b/i.test(title);
  const noticeLinks = notices
    .filter((n) => n.doi)
    .map((n) => ({ href: doiUrl(n.doi!), text: `${n.name} notice${n.date ? ` (${n.date})` : ""}` }));
  const noticeLines = notices.map(
    (n) => `${n.name}${n.date ? `, ${n.date}` : ""} (reported by ${n.sources.join(" and ")}).`,
  );
  const isRetracted = (lastRed && !reinstated) || (!lastRed && (o?.is_retracted || titleSaysRetracted));

  if (isRetracted) {
    const what = lastRed ? lastRed.name.toLowerCase() : "retracted";
    const headline = lastRed
      ? `This paper has a ${what} notice${lastRed.date ? ` (${lastRed.date})` : ""}.`
      : "This paper is marked as retracted.";
    red.push(lastRed ? `It has a ${what} notice.` : "It is marked as retracted.");
    signals.push({
      key: "retraction",
      label: "Retractions & corrections",
      level: "red",
      title: headline,
      details: [
        "A retraction means the journal no longer stands behind the paper, usually because of serious errors, misconduct or results that could not be trusted. Do not cite it as evidence.",
        ...(lastRed ? [] : [
          o?.is_retracted
            ? "OpenAlex marks it as retracted, but no retraction notice was found in Crossref. Check the journal's page to confirm."
            : "The title itself starts with \"Retracted\" or \"Withdrawn\".",
        ]),
        ...noticeLines,
      ],
      links: noticeLinks,
      source: "Crossref (including Retraction Watch data) and OpenAlex",
    });
  } else {
    const concern = notices.filter((n) => CAUTION_UPDATES.has(n.type));
    const corrections = notices.filter((n) => !CAUTION_UPDATES.has(n.type) && !RED_UPDATES.has(n.type));
    if (concern.length) {
      caution.push(`It has ${concern.map((n) => n.name.toLowerCase()).join(" and ")} notice(s).`);
      signals.push({
        key: "retraction",
        label: "Retractions & corrections",
        level: "caution",
        title: `${concern[concern.length - 1].name} on record.`,
        details: [
          "An expression of concern means the journal has doubts about the paper (for example about the data) and is warning readers while it investigates. A partial retraction means part of the paper was withdrawn.",
          ...noticeLines,
        ],
        links: noticeLinks,
        source: "Crossref (including Retraction Watch data)",
      });
    } else if (reinstated) {
      caution.push("It was retracted and later reinstated.");
      signals.push({
        key: "retraction",
        label: "Retractions & corrections",
        level: "caution",
        title: "Retracted, then reinstated.",
        details: [
          "The paper was retracted and later restored by the journal. Read the notices to understand what happened.",
          ...noticeLines,
        ],
        links: noticeLinks,
        source: "Crossref (including Retraction Watch data)",
      });
    } else if (corrections.length) {
      signals.push({
        key: "retraction",
        label: "Retractions & corrections",
        level: "info",
        title: `No retraction found, but ${plural(corrections.length, "correction or update")} on record.`,
        details: [
          "Corrections are normal and often a sign that errors get fixed. Open the notice to see whether it changes the main result or only a small detail.",
          ...noticeLines,
        ],
        links: noticeLinks,
        source: "Crossref (including Retraction Watch data)",
      });
    } else {
      signals.push({
        key: "retraction",
        label: "Retractions & corrections",
        level: c ? "good" : "unknown",
        title: c ? "No retraction, correction or expression of concern found." : "Could not check retraction notices.",
        details: c
          ? ["Checked against Crossref, which includes the Retraction Watch database, and OpenAlex. Databases can lag by weeks, so a very recent retraction might not show yet."]
          : [`${noCrossref} OpenAlex does not mark it as retracted.`],
        source: c ? "Crossref (including Retraction Watch data) and OpenAlex" : "OpenAlex",
      });
    }
  }

  // DOI người dùng dán là thông báo rút bài/đính chính của bài khác
  const noticeTarget = c?.["update-to"]?.find((u) => u.DOI);
  const noticeFor = noticeTarget?.DOI?.toLowerCase();

  // 2. Đã bình duyệt (peer review) hay chưa
  const preprintOf = relationDois(c, "is-preprint-of");
  if (merged && oaDoi && !preprintOf.includes(oaDoi)) {
    preprintOf.push(oaDoi);
  }
  const hasReview = relationDois(c, "has-review");
  const isPreprint =
    o?.type === "preprint" ||
    c?.subtype === "preprint" ||
    c?.type === "posted-content" ||
    source?.type === "repository";
  if (isPreprint) {
    caution.push("It is a preprint, so it has not been peer-reviewed (yet).");
    signals.push({
      key: "review",
      label: "Peer review",
      level: "caution",
      title: "Preprint: not peer-reviewed.",
      details: [
        "A preprint is shared before (or without) review by independent experts. It can be good science, but nobody outside the author team has formally checked it yet.",
        preprintOf.length
          ? "A published version is linked to this preprint. Check that version instead, since it went through a journal's review."
          : isArxiv
            ? "Many arXiv papers are later published in a journal or at a conference, sometimes under a different title or DOI. Search the title to look for that version."
            : "No published version is linked to it in Crossref. That can mean it is still under review, was rejected, or the link was simply not recorded.",
      ],
      links: preprintOf.map((d) => ({ href: `/tools/paper-check?q=${encodeURIComponent(d)}`, text: `Check the published version (${d})` })),
      source: "Crossref and OpenAlex",
    });
  } else if (c?.type === "journal-article" || (o?.type && ["article", "review", "letter"].includes(o.type) && source?.type === "journal")) {
    signals.push({
      key: "review",
      label: "Peer review",
      level: "good",
      title: "Published in a journal.",
      details: [
        "Journal articles usually go through peer review, but how careful that review is varies a lot between journals. See the journal check below.",
        ...(o?.type === "review" ? ["This is a review article: it summarises other studies rather than reporting a new experiment."] : []),
        ...(hasReview.length ? ["Crossref links reviews or expert evaluations of this paper (for example open peer-review reports). Open them to see what other experts said."] : []),
      ],
      links: hasReview.slice(0, 3).map((d, i) => ({ href: doiUrl(d), text: `Linked review ${i + 1}` })),
      source: "Crossref and OpenAlex",
    });
  } else if (c?.type === "proceedings-article" || source?.type === "conference") {
    signals.push({
      key: "review",
      label: "Peer review",
      level: "info",
      title: "Conference paper.",
      details: ["Conference papers are usually reviewed, but standards range from very strict (top computer-science venues) to light. Check the conference's reputation in its field."],
      source: "Crossref and OpenAlex",
    });
  } else {
    signals.push({
      key: "review",
      label: "Peer review",
      level: "unknown",
      title: `Type: ${typeLabel}. Peer review status unclear.`,
      details: ["This is not a standard journal article or preprint, so the databases do not say whether it was peer-reviewed."],
      source: "Crossref and OpenAlex",
    });
  }

  // 3. Tạp chí / nơi xuất bản
  if (source && source.type === "journal") {
    const details: string[] = [];
    let level: Level = "info";
    const line = `${venueCase(cleanText(source.display_name))}${publisher ? `, published by ${publisher}` : ""}.`;
    if (source.is_core) {
      level = "good";
      details.push("The journal is on the CWTS Core Sources list (used for the Leiden Ranking): an international scientific journal whose papers regularly cite and are cited by other core journals.");
    }
    if (source.is_in_doaj) {
      level = "good";
      details.push("The journal is listed in DOAJ, the Directory of Open Access Journals, which vets open-access journals for basic editorial and peer-review standards.");
    }
    if (!source.is_core && !source.is_in_doaj) {
      if (source.is_oa) {
        level = "caution";
        caution.push("The journal is open access but not listed in DOAJ or on the CWTS Core list.");
        details.push("This is a fully open-access journal that is not listed in DOAJ and not on the CWTS Core list. Most such journals are fine, but low-quality \"predatory\" journals (which charge authors and do little real review) also look like this. Check the journal's website, editorial board and review process before trusting it.");
      } else {
        details.push("The journal is not on the CWTS Core list. Many good regional, national-language or specialist journals are not either, so this alone is not a warning.");
      }
    }
    signals.push({
      key: "venue",
      label: "Journal",
      level,
      title: line,
      details,
      source: "OpenAlex (CWTS Core list, DOAJ)",
    });
  } else if (venue) {
    signals.push({
      key: "venue",
      label: "Where it was published",
      level: "info",
      title: `${venue}${publisher ? `, ${publisher}` : ""}.`,
      details: [
        source?.type === "repository" || isPreprint
          ? "This is a repository or preprint server: it hosts papers but does not peer-review them."
          : "Not a journal, so the journal checks (CWTS Core list, DOAJ) do not apply.",
      ],
      source: "Crossref and OpenAlex",
    });
  } else {
    signals.push({
      key: "venue",
      label: "Journal",
      level: "unknown",
      title: "No journal information found.",
      details: ["Neither Crossref nor OpenAlex lists where this was published."],
      source: "Crossref and OpenAlex",
    });
  }

  // 4. Trích dẫn (mức độ được chú ý, KHÔNG phải mức độ đúng)
  const cites = o?.cited_by_count ?? c?.["is-referenced-by-count"];
  const age = year ? now.getUTCFullYear() - year : undefined;
  if (typeof cites === "number") {
    const pct = o?.citation_normalized_percentile;
    const details = [
      "Citations show how much other researchers have used or discussed a paper. They do not show it is correct: papers are also cited to criticise them, and retracted papers can keep being cited for years.",
    ];
    if (pct?.is_in_top_1_percent) details.push("Compared with papers of the same field and year, it is in the top 1% most cited.");
    else if (pct?.is_in_top_10_percent) details.push("Compared with papers of the same field and year, it is in the top 10% most cited.");
    if (typeof o?.fwci === "number") {
      details.push(`Field-weighted citation impact: ${o.fwci.toFixed(2)} (1.00 = average for similar papers; above 1 = cited more than average).`);
    }
    if (merged) details.push("This count is for the preprint only. The published version is counted separately.");
    if (age !== undefined && age <= 2) details.push("The paper is recent, so a low count is normal: citations take years to build up.");
    signals.push({
      key: "citations",
      label: "Citations",
      level: "info",
      title: `Cited ${plural(cites, "time")}.`,
      details,
      source: o ? "OpenAlex" : "Crossref",
    });
  }

  // 5. Năm xuất bản
  if (year && age !== undefined) {
    signals.push({
      key: "age",
      label: "Age",
      level: "info",
      title: `Published in ${year}${age > 0 ? ` (${plural(age, "year")} ago)` : ""}.`,
      details: [
        age >= 10
          ? "An older paper can still be solid, but the field may have moved on. Look for newer studies or reviews that tested the same claim."
          : age <= 1
            ? "Very new: few other researchers have had time to test, repeat or criticise it."
            : "Recent enough to be current, old enough that others may have responded to it.",
      ],
      source: "Crossref and OpenAlex",
    });
  }

  // 6. Tài trợ và xung đột lợi ích
  const crossrefFunders = (c?.funder ?? []).map((f) => cleanText(f.name)).filter(Boolean);
  const openAlexFunders = (o?.funders ?? []).map((f) => cleanText(f.display_name)).filter(Boolean);
  const funders = [...new Set([...crossrefFunders, ...openAlexFunders])];
  // OpenAlex ghép nhà tài trợ tự động nên đôi khi sai (nhất là bài có nhiều phiên bản)
  const fundersOnlyFromOpenAlex = funders.length > 0 && crossrefFunders.length === 0;
  signals.push({
    key: "funding",
    label: "Funding & conflicts of interest",
    level: "unknown",
    title: funders.length ? `Funding listed: ${funders.slice(0, 4).join("; ")}${funders.length > 4 ? ` and ${funders.length - 4} more` : ""}.` : "No funding information in the open records.",
    details: [
      "Conflicts of interest are not available in open databases, so this tool cannot check them. Read the paper's \"Competing interests\" or \"Funding\" section, and ask: does the funder gain if the result comes out a certain way?",
      ...(funders.length ? [] : ["Missing funding data does not mean there was no funding; many publishers simply do not send it."]),
      ...(fundersOnlyFromOpenAlex
        ? ["This funder list comes only from OpenAlex, which matches funders to papers automatically and is sometimes wrong. Check the paper's acknowledgements to confirm."]
        : []),
    ],
    source: "Crossref and OpenAlex",
  });

  // 7. Đọc bản miễn phí
  // Bản miễn phí của bản ghi đã gộp (thường là bản đã xuất bản) vẫn hữu ích cho người đọc
  const oaUrl =
    oaAny?.best_oa_location?.landing_page_url ?? oaAny?.best_oa_location?.pdf_url ?? oaAny?.open_access?.oa_url ?? undefined;
  if (oaAny) {
    signals.push({
      key: "access",
      label: "Read it yourself",
      level: "info",
      title: oaAny.open_access?.is_oa ? "A free version is available." : "No free version found.",
      details: [
        oaAny.open_access?.is_oa
          ? "The best check is still reading the paper: who was studied, how many, and whether the conclusion matches the data."
          : "The paper seems to be behind a paywall. Try your library, or email the author: most are happy to share a copy.",
      ],
      links: oaUrl ? [{ href: oaUrl, text: "Open the free version" }] : undefined,
      source: "OpenAlex",
    });
  }

  const noticeName = noticeTarget ? UPDATE_NAMES[normType(noticeTarget.type)] : undefined;
  const overall: Report["overall"] = noticeFor
    ? {
        level: "caution",
        headline: noticeName
          ? `This is a ${noticeName.toLowerCase()} notice, not a research paper.`
          : "This is a notice, not a research paper.",
        reasons: ["The DOI points to a notice about another paper. Check the original paper to see its status."],
      }
    : red.length
    ? { level: "red", headline: "Red flag: do not rely on this paper.", reasons: [...red, ...caution] }
    : caution.length
      ? { level: "caution", headline: "Use with caution.", reasons: caution }
      : {
          level: "clear",
          headline: "No red flags found in the basic checks.",
          reasons: [
            "That does not prove the findings are right. It means no retraction or concern notice was found and none of the checks below raised a warning.",
            ...(c
              ? []
              : [
                  isArxiv
                    ? "This is an arXiv DOI, which Crossref does not cover, so retraction notices could only be partly checked."
                    : "Crossref has no record of this DOI, so retraction notices could only be partly checked.",
                ]),
          ],
        };

  return {
    doi,
    paper: {
      title,
      authors,
      venue,
      publisher,
      year,
      type: typeLabel,
      url: doiUrl(doi),
    },
    overall,
    signals,
    unavailable,
    noticeFor,
  };
}
