// Biến dữ liệu thô từ Crossref + OpenAlex thành một báo cáo dễ đọc.
// Hàm thuần (không gọi mạng) để dễ kiểm tra bằng dữ liệu mẫu.
// Nguyên tắc: chỉ nói điều dữ liệu cho thấy, ghi rõ nguồn, và nói rõ khi không biết.
import { localePath, translator, type Locale } from "../i18n";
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

function dateOf(d: DateParts | undefined, locale: Locale): string | undefined {
  const p = d?.["date-parts"]?.[0];
  if (!p || typeof p[0] !== "number") return undefined;
  const [y, m, day] = p;
  if (!m) return String(y);
  if (locale === "vi") return day ? `${day}/${m}/${y}` : `${m}/${y}`;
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

const UPDATE_NAMES_VI: Record<string, string> = {
  retraction: "Thông báo rút bài",
  partial_retraction: "Thông báo rút một phần bài",
  withdrawal: "Thông báo thu hồi bài",
  removal: "Thông báo gỡ bài",
  expression_of_concern: "Thông báo quan ngại",
  correction: "Đính chính",
  erratum: "Đính chính (erratum)",
  corrigendum: "Đính chính (corrigendum)",
  addendum: "Phần bổ sung",
  clarification: "Phần làm rõ",
  reinstatement: "Thông báo khôi phục bài",
  new_version: "Phiên bản mới",
  new_edition: "Ấn bản mới",
};

const RED_UPDATES = new Set(["retraction", "withdrawal", "removal"]);
const CAUTION_UPDATES = new Set(["expression_of_concern", "partial_retraction"]);

type Notice = { type: string; name: string; date?: string; doi?: string; sources: string[]; sortKey: number };

function collectNotices(updates: CrossrefUpdate[] | undefined, locale: Locale): Notice[] {
  const names = locale === "vi" ? UPDATE_NAMES_VI : UPDATE_NAMES;
  const byKey = new Map<string, Notice>();
  for (const u of updates ?? []) {
    const type = normType(u.type);
    if (!type) continue;
    const key = `${type}|${(u.DOI ?? "").toLowerCase()}`;
    const src = u.source === "retraction-watch" ? "Retraction Watch" : u.source === "publisher" ? translator(locale)("publisher", "nhà xuất bản") : u.source ?? "Crossref";
    const p = u.updated?.["date-parts"]?.[0] ?? [];
    const sortKey = (p[0] ?? 0) * 10000 + (p[1] ?? 0) * 100 + (p[2] ?? 0);
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.sources.includes(src)) existing.sources.push(src);
      continue;
    }
    byKey.set(key, {
      type,
      name: names[type] ?? (cleanText(u.label) || type),
      date: dateOf(u.updated, locale),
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

const TYPES_VI: Record<string, string> = {
  "Journal article": "Bài tạp chí",
  "Conference paper": "Bài hội nghị",
  "Posted content (often a preprint)": "Bài đăng tự do (thường là preprint)",
  "Book chapter": "Chương sách",
  Book: "Sách",
  Dataset: "Bộ dữ liệu",
  Report: "Báo cáo",
  "Thesis or dissertation": "Luận văn hoặc luận án",
  "Peer-review report": "Báo cáo bình duyệt",
  Article: "Bài nghiên cứu",
  Preprint: "Preprint (chưa bình duyệt)",
  "Review article": "Bài tổng quan",
  Editorial: "Bài xã luận",
  Letter: "Thư gửi toà soạn",
  "Correction notice": "Thông báo đính chính",
  "Retraction notice": "Thông báo rút bài",
  "Unknown type": "Không rõ loại",
};

// ---------- Báo cáo ----------

export function buildReport(
  doi: string,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  { now = new Date(), locale = "en" }: { now?: Date; locale?: Locale } = {},
): Report | null {
  const t = translator(locale);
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
    ? t("This is an arXiv DOI. arXiv registers its DOIs with DataCite, not Crossref, so Crossref's retraction data (including Retraction Watch) does not cover it. arXiv marks withdrawn papers on the paper's own page.", "Đây là DOI của arXiv. arXiv đăng ký DOI với DataCite chứ không phải Crossref, nên dữ liệu rút bài của Crossref (gồm Retraction Watch) không có bài này. arXiv ghi rõ bài bị rút ngay trên trang của bài.")
    : t("Crossref has no record of this DOI (or could not be reached), so notices from Retraction Watch could not be checked.", "Crossref không có DOI này (hoặc không kết nối được), nên chưa kiểm tra được thông báo từ Retraction Watch.");

  const unavailable: string[] = [];
  if (cr.status === "error") unavailable.push("Crossref");
  if (oa.status === "error") unavailable.push("OpenAlex");

  const source = o?.primary_location?.source ?? undefined;
  const title = cleanText(c?.title?.[0]) || cleanText(o?.display_name) || t("Untitled", "Không có tên");
  const year = yearOf(c?.published) ?? yearOf(c?.issued) ?? o?.publication_year ?? undefined;
  const venue =
    cleanText(c?.["container-title"]?.[0]) ||
    venueCase(cleanText(source?.display_name)) ||
    cleanText(c?.institution?.[0]?.name) ||
    undefined;
  const publisher = cleanText(c?.publisher) || cleanText(source?.host_organization_name) || undefined;
  const typeEn =
    (crossrefPreprint && "Preprint") ||
    (o?.type && OPENALEX_TYPES[o.type]) || (c?.type && CROSSREF_TYPES[c.type]) || cleanText(c?.type ?? o?.type) || "Unknown type";
  const typeLabel = t(typeEn, TYPES_VI[typeEn] ?? typeEn);

  const crossrefNames = (c?.author ?? []).map((a) => cleanText(a.family ? `${a.given ?? ""} ${a.family}` : a.name)).filter(Boolean);
  // Bài không có trong Crossref (ví dụ arXiv): lấy tên tác giả từ OpenAlex
  const names = crossrefNames.length
    ? crossrefNames
    : (o?.authorships ?? []).map((a) => cleanText(a.author?.display_name)).filter(Boolean);
  const authors = names.length > 3 ? `${names.slice(0, 3).join(", ")} ${t(`and ${names.length - 3} more`, `và ${names.length - 3} người khác`)}` : names.join(", ");

  const signals: Signal[] = [];
  const red: string[] = [];
  const caution: string[] = [];

  // 1. Rút bài, đính chính, bày tỏ quan ngại
  const notices = collectNotices(c?.["updated-by"], locale);
  const lastRed = [...notices].reverse().find((n) => RED_UPDATES.has(n.type));
  const reinstated = lastRed && notices.some((n) => n.type === "reinstatement" && n.sortKey > lastRed.sortKey);
  const titleSaysRetracted = /^\s*(retracted|withdrawn)\b/i.test(title);
  const noticeLinks = notices
    .filter((n) => n.doi)
    .map((n) => ({ href: doiUrl(n.doi!), text: `${t(`${n.name} notice`, n.name)}${n.date ? ` (${n.date})` : ""}` }));
  const noticeLines = notices.map(
    (n) => `${n.name}${n.date ? `, ${n.date}` : ""} (${t("reported by", "theo")} ${n.sources.join(t(" and ", " và "))}).`,
  );
  const isRetracted = (lastRed && !reinstated) || (!lastRed && (o?.is_retracted || titleSaysRetracted));

  if (isRetracted) {
    const what = lastRed?.name.toLowerCase();
    const when = lastRed?.date ? ` (${lastRed.date})` : "";
    const headline = lastRed
      ? t(`This paper has a ${what} notice${when}.`, `Bài này có ${what}${when}.`)
      : t("This paper is marked as retracted.", "Bài này được đánh dấu là đã bị rút lại.");
    red.push(
      lastRed
        ? t(`It has a ${what} notice.`, `Bài có ${what}.`)
        : t("It is marked as retracted.", "Bài được đánh dấu là đã bị rút lại."),
    );
    signals.push({
      key: "retraction",
      label: t("Retractions & corrections", "Rút bài & đính chính"),
      level: "red",
      title: headline,
      details: [
        t("A retraction means the journal no longer stands behind the paper, usually because of serious errors, misconduct or results that could not be trusted. Do not cite it as evidence.", "Rút bài nghĩa là tạp chí không còn đứng sau bài này nữa, thường vì có sai sót nghiêm trọng, gian lận, hoặc kết quả không đáng tin. Đừng trích dẫn bài này làm bằng chứng."),
        ...(lastRed ? [] : [
          o?.is_retracted
            ? t("OpenAlex marks it as retracted, but no retraction notice was found in Crossref. Check the journal's page to confirm.", "OpenAlex đánh dấu bài đã bị rút lại, nhưng Crossref không có thông báo rút bài. Bạn xem trang của tạp chí để chắc chắn.")
            : t("The title itself starts with \"Retracted\" or \"Withdrawn\".", "Ngay tên bài đã bắt đầu bằng \"Retracted\" (đã rút) hoặc \"Withdrawn\" (đã thu hồi)."),
        ]),
        ...noticeLines,
      ],
      links: noticeLinks,
      source: t("Crossref (including Retraction Watch data) and OpenAlex", "Crossref (gồm dữ liệu Retraction Watch) và OpenAlex"),
    });
  } else {
    const concern = notices.filter((n) => CAUTION_UPDATES.has(n.type));
    const corrections = notices.filter((n) => !CAUTION_UPDATES.has(n.type) && !RED_UPDATES.has(n.type));
    if (concern.length) {
      caution.push(
        t(
          `It has ${concern.map((n) => n.name.toLowerCase()).join(" and ")} notice(s).`,
          `Bài có ${concern.map((n) => n.name.toLowerCase()).join(" và ")}.`,
        ),
      );
      signals.push({
        key: "retraction",
        label: t("Retractions & corrections", "Rút bài & đính chính"),
        level: "caution",
        title: t(`${concern[concern.length - 1].name} on record.`, `Có ${concern[concern.length - 1].name.toLowerCase()}.`),
        details: [
          t("An expression of concern means the journal has doubts about the paper (for example about the data) and is warning readers while it investigates. A partial retraction means part of the paper was withdrawn.", "Thông báo quan ngại nghĩa là tạp chí đang nghi ngờ bài này (ví dụ về dữ liệu) và cảnh báo người đọc trong lúc điều tra. Rút một phần nghĩa là một phần của bài đã bị rút lại."),
          ...noticeLines,
        ],
        links: noticeLinks,
        source: t("Crossref (including Retraction Watch data)", "Crossref (gồm dữ liệu Retraction Watch)"),
      });
    } else if (reinstated) {
      caution.push(t("It was retracted and later reinstated.", "Bài từng bị rút lại rồi được khôi phục."));
      signals.push({
        key: "retraction",
        label: t("Retractions & corrections", "Rút bài & đính chính"),
        level: "caution",
        title: t("Retracted, then reinstated.", "Từng bị rút lại, sau đó được khôi phục."),
        details: [
          t("The paper was retracted and later restored by the journal. Read the notices to understand what happened.", "Tạp chí đã rút bài rồi khôi phục lại. Bạn đọc các thông báo để hiểu chuyện gì đã xảy ra."),
          ...noticeLines,
        ],
        links: noticeLinks,
        source: t("Crossref (including Retraction Watch data)", "Crossref (gồm dữ liệu Retraction Watch)"),
      });
    } else if (corrections.length) {
      signals.push({
        key: "retraction",
        label: t("Retractions & corrections", "Rút bài & đính chính"),
        level: "info",
        title: t(
          `No retraction found, but ${plural(corrections.length, "correction or update")} on record.`,
          `Không thấy thông báo rút bài, nhưng có ${corrections.length} đính chính hoặc cập nhật.`,
        ),
        details: [
          t("Corrections are normal and often a sign that errors get fixed. Open the notice to see whether it changes the main result or only a small detail.", "Đính chính là chuyện bình thường, và thường cho thấy lỗi được sửa đàng hoàng. Bạn mở thông báo để xem nó đổi kết quả chính hay chỉ một chi tiết nhỏ."),
          ...noticeLines,
        ],
        links: noticeLinks,
        source: t("Crossref (including Retraction Watch data)", "Crossref (gồm dữ liệu Retraction Watch)"),
      });
    } else {
      signals.push({
        key: "retraction",
        label: t("Retractions & corrections", "Rút bài & đính chính"),
        level: c ? "good" : "unknown",
        title: c ? t("No retraction, correction or expression of concern found.", "Không thấy thông báo rút bài, đính chính hay quan ngại nào.") : t("Could not check retraction notices.", "Chưa kiểm tra được thông báo rút bài."),
        details: c
          ? [t("Checked against Crossref, which includes the Retraction Watch database, and OpenAlex. Databases can lag by weeks, so a very recent retraction might not show yet.", "Đã đối chiếu với Crossref (có cả dữ liệu Retraction Watch) và OpenAlex. Các cơ sở dữ liệu có thể chậm vài tuần, nên bài mới bị rút gần đây có thể chưa hiện.")]
          : [`${noCrossref} ${t("OpenAlex does not mark it as retracted.", "OpenAlex không đánh dấu bài này là đã bị rút lại.")}`],
        source: c ? t("Crossref (including Retraction Watch data) and OpenAlex", "Crossref (gồm dữ liệu Retraction Watch) và OpenAlex") : "OpenAlex",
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
    caution.push(t("It is a preprint, so it has not been peer-reviewed (yet).", "Đây là preprint, tức là bài chưa được bình duyệt."));
    signals.push({
      key: "review",
      label: t("Peer review", "Bình duyệt"),
      level: "caution",
      title: t("Preprint: not peer-reviewed.", "Preprint: chưa được bình duyệt."),
      details: [
        t("A preprint is shared before (or without) review by independent experts. It can be good science, but nobody outside the author team has formally checked it yet.", "Preprint là bài được chia sẻ trước khi (hoặc không qua) chuyên gia độc lập đánh giá. Bài có thể vẫn tốt, nhưng chưa có ai ngoài nhóm tác giả chính thức kiểm tra."),
        preprintOf.length
          ? t("A published version is linked to this preprint. Check that version instead, since it went through a journal's review.", "Preprint này đã có bản được đăng. Bạn nên kiểm tra bản đó, vì bản đó đã qua khâu đánh giá của tạp chí.")
          : isArxiv
            ? t("Many arXiv papers are later published in a journal or at a conference, sometimes under a different title or DOI. Search the title to look for that version.", "Nhiều bài trên arXiv sau đó được đăng ở tạp chí hoặc hội nghị, có khi với tên hay DOI khác. Bạn tìm theo tên bài để xem có bản đó không.")
            : t("No published version is linked to it in Crossref. That can mean it is still under review, was rejected, or the link was simply not recorded.", "Crossref không ghi bản đã đăng nào của preprint này. Có thể bài đang chờ đánh giá, đã bị từ chối, hoặc chỉ là chưa ai ghi lại liên kết."),
      ],
      links: preprintOf.map((d) => ({ href: localePath(locale, `/tools/paper-check?q=${encodeURIComponent(d)}`), text: t(`Check the published version (${d})`, `Kiểm tra bản đã đăng (${d})`) })),
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
    });
  } else if (c?.type === "journal-article" || (o?.type && ["article", "review", "letter"].includes(o.type) && source?.type === "journal")) {
    signals.push({
      key: "review",
      label: t("Peer review", "Bình duyệt"),
      level: "good",
      title: t("Published in a journal.", "Đã đăng trên tạp chí."),
      details: [
        t("Journal articles usually go through peer review, but how careful that review is varies a lot between journals. See the journal check below.", "Bài tạp chí thường được bình duyệt, nhưng mức độ kỹ lưỡng rất khác nhau giữa các tạp chí. Bạn xem phần kiểm tra tạp chí bên dưới."),
        ...(o?.type === "review" ? [t("This is a review article: it summarises other studies rather than reporting a new experiment.", "Đây là bài tổng quan: tổng hợp các nghiên cứu khác chứ không báo cáo một thí nghiệm mới.")] : []),
        ...(hasReview.length ? [t("Crossref links reviews or expert evaluations of this paper (for example open peer-review reports). Open them to see what other experts said.", "Crossref có liên kết tới nhận xét của chuyên gia về bài này (ví dụ báo cáo bình duyệt công khai). Bạn mở ra để xem các chuyên gia khác nói gì.")] : []),
      ],
      links: hasReview.slice(0, 3).map((d, i) => ({ href: doiUrl(d), text: t(`Linked review ${i + 1}`, `Bản bình duyệt ${i + 1}`) })),
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
    });
  } else if (c?.type === "proceedings-article" || source?.type === "conference") {
    signals.push({
      key: "review",
      label: t("Peer review", "Bình duyệt"),
      level: "info",
      title: t("Conference paper.", "Bài hội nghị."),
      details: [t("Conference papers are usually reviewed, but standards range from very strict (top computer-science venues) to light. Check the conference's reputation in its field.", "Bài hội nghị thường có người đánh giá, nhưng tiêu chuẩn thì từ rất khắt khe (các hội nghị hàng đầu về khoa học máy tính) đến khá lỏng. Bạn tìm hiểu uy tín của hội nghị đó trong ngành.")],
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
    });
  } else {
    signals.push({
      key: "review",
      label: t("Peer review", "Bình duyệt"),
      level: "unknown",
      title: t(`Type: ${typeLabel}. Peer review status unclear.`, `Loại: ${typeLabel}. Chưa rõ đã bình duyệt hay chưa.`),
      details: [t("This is not a standard journal article or preprint, so the databases do not say whether it was peer-reviewed.", "Đây không phải bài tạp chí hay preprint thông thường, nên các cơ sở dữ liệu không cho biết bài đã bình duyệt hay chưa.")],
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
    });
  }

  // 3. Tạp chí / nơi xuất bản
  if (source && source.type === "journal") {
    const details: string[] = [];
    let level: Level = "info";
    const line = `${venueCase(cleanText(source.display_name))}${publisher ? t(`, published by ${publisher}`, `, do ${publisher} xuất bản`) : ""}.`;
    if (source.is_core) {
      level = "good";
      details.push(t("The journal is on the CWTS Core Sources list (used for the Leiden Ranking): an international scientific journal whose papers regularly cite and are cited by other core journals.", "Tạp chí có trong danh sách CWTS Core Sources (dùng cho bảng xếp hạng Leiden): tạp chí khoa học quốc tế, có bài thường xuyên trích dẫn và được trích dẫn bởi các tạp chí cốt lõi khác."));
    }
    if (source.is_in_doaj) {
      level = "good";
      details.push(t("The journal is listed in DOAJ, the Directory of Open Access Journals, which vets open-access journals for basic editorial and peer-review standards.", "Tạp chí có trong DOAJ (Directory of Open Access Journals), nơi xét duyệt các tạp chí truy cập mở theo tiêu chuẩn cơ bản về biên tập và bình duyệt."));
    }
    if (!source.is_core && !source.is_in_doaj) {
      if (source.is_oa) {
        level = "caution";
        caution.push(t("The journal is open access but not listed in DOAJ or on the CWTS Core list.", "Tạp chí thuộc loại truy cập mở nhưng không có trong DOAJ hay danh sách CWTS Core."));
        details.push(t("This is a fully open-access journal that is not listed in DOAJ and not on the CWTS Core list. Most such journals are fine, but low-quality \"predatory\" journals (which charge authors and do little real review) also look like this. Check the journal's website, editorial board and review process before trusting it.", "Đây là tạp chí truy cập mở hoàn toàn nhưng không có trong DOAJ và danh sách CWTS Core. Phần lớn tạp chí như vậy vẫn ổn, nhưng các tạp chí \"săn mồi\" kém chất lượng (thu tiền tác giả mà hầu như không đánh giá thật) cũng trông giống thế. Bạn xem trang web, ban biên tập và quy trình đánh giá của tạp chí trước khi tin."));
      } else {
        details.push(t("The journal is not on the CWTS Core list. Many good regional, national-language or specialist journals are not either, so this alone is not a warning.", "Tạp chí không có trong danh sách CWTS Core. Nhiều tạp chí tốt của khu vực, viết bằng tiếng bản địa hoặc chuyên ngành hẹp cũng không có, nên riêng điều này không phải cảnh báo."));
      }
    }
    signals.push({
      key: "venue",
      label: t("Journal", "Tạp chí"),
      level,
      title: line,
      details,
      source: t("OpenAlex (CWTS Core list, DOAJ)", "OpenAlex (danh sách CWTS Core, DOAJ)"),
    });
  } else if (venue) {
    signals.push({
      key: "venue",
      label: t("Where it was published", "Nơi đăng"),
      level: "info",
      title: `${venue}${publisher ? `, ${publisher}` : ""}.`,
      details: [
        source?.type === "repository" || isPreprint
          ? t("This is a repository or preprint server: it hosts papers but does not peer-review them.", "Đây là kho lưu trữ hoặc máy chủ preprint: nơi này chỉ đăng bài, không bình duyệt.")
          : t("Not a journal, so the journal checks (CWTS Core list, DOAJ) do not apply.", "Đây không phải tạp chí, nên không áp dụng các bước kiểm tra tạp chí (danh sách CWTS Core, DOAJ)."),
      ],
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
    });
  } else {
    signals.push({
      key: "venue",
      label: t("Journal", "Tạp chí"),
      level: "unknown",
      title: t("No journal information found.", "Không có thông tin về tạp chí."),
      details: [t("Neither Crossref nor OpenAlex lists where this was published.", "Cả Crossref và OpenAlex đều không ghi bài được đăng ở đâu.")],
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
    });
  }

  // 4. Trích dẫn (mức độ được chú ý, KHÔNG phải mức độ đúng)
  const cites = o?.cited_by_count ?? c?.["is-referenced-by-count"];
  const age = year ? now.getUTCFullYear() - year : undefined;
  if (typeof cites === "number") {
    const pct = o?.citation_normalized_percentile;
    const details = [
      t("Citations show how much other researchers have used or discussed a paper. They do not show it is correct: papers are also cited to criticise them, and retracted papers can keep being cited for years.", "Số trích dẫn cho biết các nhà nghiên cứu khác đã dùng hay bàn về bài này nhiều đến đâu. Nó không chứng minh bài đúng: có khi bài được trích dẫn để phê bình, và bài đã bị rút vẫn có thể được trích dẫn nhiều năm sau."),
    ];
    if (pct?.is_in_top_1_percent) details.push(t("Compared with papers of the same field and year, it is in the top 1% most cited.", "So với các bài cùng ngành, cùng năm, bài này thuộc nhóm 1% được trích dẫn nhiều nhất."));
    else if (pct?.is_in_top_10_percent) details.push(t("Compared with papers of the same field and year, it is in the top 10% most cited.", "So với các bài cùng ngành, cùng năm, bài này thuộc nhóm 10% được trích dẫn nhiều nhất."));
    if (typeof o?.fwci === "number") {
      details.push(
        t(
          `Field-weighted citation impact: ${o.fwci.toFixed(2)} (1.00 = average for similar papers; above 1 = cited more than average).`,
          `Chỉ số trích dẫn so với các bài cùng ngành: ${o.fwci.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (1,00 = trung bình của các bài tương tự; trên 1 = được trích dẫn nhiều hơn trung bình).`,
        ),
      );
    }
    if (merged) details.push(t("This count is for the preprint only. The published version is counted separately.", "Con số này chỉ tính cho bản preprint. Bản đã đăng được đếm riêng."));
    if (age !== undefined && age <= 2) details.push(t("The paper is recent, so a low count is normal: citations take years to build up.", "Bài còn mới nên số trích dẫn thấp là bình thường: phải mất nhiều năm mới tích luỹ được."));
    signals.push({
      key: "citations",
      label: t("Citations", "Trích dẫn"),
      level: "info",
      title: t(`Cited ${plural(cites, "time")}.`, `Được trích dẫn ${cites.toLocaleString("vi-VN")} lần.`),
      details,
      source: o ? "OpenAlex" : "Crossref",
    });
  }

  // 5. Năm xuất bản
  if (year && age !== undefined) {
    signals.push({
      key: "age",
      label: t("Age", "Tuổi của bài"),
      level: "info",
      title: t(
        `Published in ${year}${age > 0 ? ` (${plural(age, "year")} ago)` : ""}.`,
        `Đăng năm ${year}${age > 0 ? ` (${age} năm trước)` : ""}.`,
      ),
      details: [
        age >= 10
          ? t("An older paper can still be solid, but the field may have moved on. Look for newer studies or reviews that tested the same claim.", "Bài cũ vẫn có thể vững, nhưng ngành đó có thể đã tiến xa hơn. Bạn tìm thêm nghiên cứu hoặc bài tổng quan mới hơn về cùng vấn đề.")
          : age <= 1
            ? t("Very new: few other researchers have had time to test, repeat or criticise it.", "Rất mới: chưa nhiều nhà nghiên cứu khác kịp kiểm chứng, lặp lại hay phê bình.")
            : t("Recent enough to be current, old enough that others may have responded to it.", "Đủ mới để còn cập nhật, đủ lâu để người khác có thể đã phản hồi."),
      ],
      source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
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
    label: t("Funding & conflicts of interest", "Tài trợ & xung đột lợi ích"),
    level: "unknown",
    title: funders.length
      ? t(
          `Funding listed: ${funders.slice(0, 4).join("; ")}${funders.length > 4 ? ` and ${funders.length - 4} more` : ""}.`,
          `Nhà tài trợ được ghi: ${funders.slice(0, 4).join("; ")}${funders.length > 4 ? ` và ${funders.length - 4} nơi khác` : ""}.`,
        )
      : t("No funding information in the open records.", "Dữ liệu mở không có thông tin tài trợ."),
    details: [
      t("Conflicts of interest are not available in open databases, so this tool cannot check them. Read the paper's \"Competing interests\" or \"Funding\" section, and ask: does the funder gain if the result comes out a certain way?", "Các cơ sở dữ liệu mở không có thông tin xung đột lợi ích, nên công cụ này không kiểm tra được. Bạn đọc mục \"Competing interests\" hoặc \"Funding\" trong bài và tự hỏi: bên tài trợ có lợi nếu kết quả nghiêng về một phía không?"),
      ...(funders.length ? [] : [t("Missing funding data does not mean there was no funding; many publishers simply do not send it.", "Thiếu dữ liệu không có nghĩa là không có tài trợ; nhiều nhà xuất bản đơn giản là không gửi thông tin này.")]),
      ...(fundersOnlyFromOpenAlex
        ? [t("This funder list comes only from OpenAlex, which matches funders to papers automatically and is sometimes wrong. Check the paper's acknowledgements to confirm.", "Danh sách này chỉ lấy từ OpenAlex, nơi ghép nhà tài trợ với bài một cách tự động và đôi khi sai. Bạn xem phần lời cảm ơn trong bài để chắc chắn.")]
        : []),
    ],
    source: t("Crossref and OpenAlex", "Crossref và OpenAlex"),
  });

  // 7. Đọc bản miễn phí
  // Bản miễn phí của bản ghi đã gộp (thường là bản đã xuất bản) vẫn hữu ích cho người đọc
  const oaUrl =
    oaAny?.best_oa_location?.landing_page_url ?? oaAny?.best_oa_location?.pdf_url ?? oaAny?.open_access?.oa_url ?? undefined;
  if (oaAny) {
    signals.push({
      key: "access",
      label: t("Read it yourself", "Tự đọc bài"),
      level: "info",
      title: oaAny.open_access?.is_oa ? t("A free version is available.", "Có bản đọc miễn phí.") : t("No free version found.", "Không thấy bản miễn phí."),
      details: [
        oaAny.open_access?.is_oa
          ? t("The best check is still reading the paper: who was studied, how many, and whether the conclusion matches the data.", "Cách kiểm tra tốt nhất vẫn là đọc bài: nghiên cứu trên ai, bao nhiêu người, và kết luận có khớp với dữ liệu không.")
          : t("The paper seems to be behind a paywall. Try your library, or email the author: most are happy to share a copy.", "Có vẻ phải trả phí mới đọc được bài này. Bạn thử qua thư viện trường, hoặc gửi email cho tác giả: phần lớn sẵn lòng gửi một bản."),
      ],
      links: oaUrl ? [{ href: oaUrl, text: t("Open the free version", "Mở bản miễn phí") }] : undefined,
      source: "OpenAlex",
    });
  }

  const noticeName = noticeTarget ? t(UPDATE_NAMES, UPDATE_NAMES_VI)[normType(noticeTarget.type)] : undefined;
  const overall: Report["overall"] = noticeFor
    ? {
        level: "caution",
        headline: noticeName
          ? t(`This is a ${noticeName.toLowerCase()} notice, not a research paper.`, `Đây là ${noticeName.toLowerCase()}, không phải bài nghiên cứu.`)
          : t("This is a notice, not a research paper.", "Đây là một thông báo, không phải bài nghiên cứu."),
        reasons: [t("The DOI points to a notice about another paper. Check the original paper to see its status.", "DOI này trỏ tới một thông báo về bài khác. Bạn kiểm tra bài gốc để biết tình trạng của nó.")],
      }
    : red.length
    ? { level: "red", headline: t("Red flag: do not rely on this paper.", "Cảnh báo đỏ: đừng dựa vào bài này."), reasons: [...red, ...caution] }
    : caution.length
      ? { level: "caution", headline: t("Use with caution.", "Cần thận trọng khi dùng."), reasons: caution }
      : {
          level: "clear",
          headline: t("No red flags found in the basic checks.", "Không thấy cảnh báo đỏ nào trong các bước kiểm tra cơ bản."),
          reasons: [
            t("That does not prove the findings are right. It means no retraction or concern notice was found and none of the checks below raised a warning.", "Điều này không chứng minh kết quả của bài là đúng. Nó chỉ có nghĩa là không thấy thông báo rút bài hay quan ngại, và các bước kiểm tra bên dưới không có cảnh báo nào."),
            ...(c
              ? []
              : [
                  isArxiv
                    ? t("This is an arXiv DOI, which Crossref does not cover, so retraction notices could only be partly checked.", "Đây là DOI của arXiv, Crossref không có, nên chỉ kiểm tra được một phần thông báo rút bài.")
                    : t("Crossref has no record of this DOI, so retraction notices could only be partly checked.", "Crossref không có DOI này, nên chỉ kiểm tra được một phần thông báo rút bài."),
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
