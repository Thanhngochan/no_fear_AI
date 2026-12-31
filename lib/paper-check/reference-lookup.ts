// Tra từng trích dẫn trong danh sách tài liệu tham khảo (chỉ chạy trên server).
// Có DOI/arXiv/PMID: tra mã đó rồi xem tên bài có khớp không. Mã không có ở đâu thì tìm tiếp theo tên bài.
// Không có mã: tìm theo tên bài (OpenAlex) và theo cả trích dẫn (Crossref), chọn kết quả giống nhất.
// Bài tìm được còn được kiểm tra rút bài như Paper Check thường.
import { translator, type Locale } from "../i18n";
import { paperAbstract, type PaperAbstract } from "./abstract";
import { buildReport, type Report } from "./analyze";
import { citeAll, type Citations } from "./cite-all";
import { bibtexEntry } from "./cite-bibtex";
import { fullTitle } from "./cite-source";
import { MATCH_THRESHOLD } from "./match";
import { findBook, type BookResult } from "./open-library";
import { crossrefFirstAuthor, openAlexFirstAuthor } from "./first-author";
import { isVietnameseText } from "./vietnamese";
import {
  bareDoi,
  fetchCrossrefWork,
  fetchOpenAlexByPmid,
  fetchOpenAlexWork,
  searchCrossref,
  searchOpenAlex,
  type CrossrefWork,
  type Fetched,
  type OpenAlexWork,
  type SearchHit,
} from "./sources";
import {
  judgeIdMatch,
  isCertain,
  judgeMatch,
  sameDetails,
  sameSource,
  scoreCandidate,
  compareDetails,
  type Candidate,
  type Compared,
  type MatchJudgement,
  type ParsedReference,
} from "./references";
import { findPage, type PageResult } from "./web-page";
import { couldBeBook, listPlaces, selfCheck, sourceType, webLink, type SelfCheck } from "./source-type";

// unsupported = sách, báo cáo, trang web: không có trong Crossref/OpenAlex cũng không nói lên điều gì
export type RefStatus = "found" | "check" | "not_found" | "retracted" | "unsupported" | "error";

export type RefResult = {
  raw: string;
  status: RefStatus;
  match?: Candidate;
  notes: string[];
  compare?: Compared[]; // chỉ có khi status là "check" hoặc "retracted"
  book?: boolean; // tìm thấy nhờ Open Library: chưa viết được trích dẫn, người dùng tự thêm vào danh mục
  page?: boolean; // trang web có thật (link mở ra đúng trang có tên này): người dùng giữ nguyên trích dẫn đã viết
  links?: SelfCheck["links"]; // nơi để tự kiểm tra ("unsupported", "not_found"), hoặc trang của cuốn sách trên Open Library
  citations?: Citations; // cùng một nguồn viết theo từng kiểu (cite-styles.ts)
  bibtex?: string; // một mục BibTeX cho Zotero, có trong cùng những trường hợp như `citations`
  abstract?: PaperAbstract; // chỉ có khi status là "found" và nguồn cho phép hiện
};

// Gọi tối đa `limit` việc cùng lúc, giữ nguyên thứ tự kết quả
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

function candidateFrom(doi: string, report: Report, cr: Fetched<CrossrefWork>, oa: Fetched<OpenAlexWork>): Candidate {
  const crAuthor = cr.status === "ok" ? crossrefFirstAuthor(cr.data.author, cr.data.title?.[0]) : {};
  const oaAuthor = oa.status === "ok" ? openAlexFirstAuthor(oa.data.authorships, oa.data.display_name) : {};
  return {
    doi,
    title: report.paper.title,
    year: report.paper.year,
    ...(crAuthor.firstAuthor ? crAuthor : oaAuthor),
    journal: report.paper.venue,
  };
}

// Bài bị rút (hoặc là thông báo rút bài): ghi rõ, vì đây là điều quan trọng nhất cần biết
function withFlags(result: RefResult, report: Report, locale: Locale): RefResult {
  if (report.overall.level === "red" && !report.noticeFor) {
    // Câu có cả ngày rút bài: "This paper has a retraction notice (2 February 2010)."
    const why = report.signals.find((s) => s.key === "retraction")?.title ?? report.overall.reasons[0];
    return { ...result, status: "retracted", notes: [why ?? translator(locale)("Retracted.", "Đã bị rút lại."), ...result.notes] };
  }
  const concern = report.signals.find((s) => s.key === "retraction" && s.level === "caution");
  if (concern) return { ...result, notes: [concern.title, ...result.notes] };
  return result;
}

// Nguồn bị cảnh báo thì kèm bảng so phần dán vào với bài tìm được
function withCompare(result: RefResult, ref: ParsedReference): RefResult {
  if (result.compare || !result.match || (result.status !== "check" && result.status !== "retracted")) return result;
  return { ...result, compare: compareDetails(ref, result.match) };
}

// Crossref hay để phụ đề ở ô riêng, nên tên bài trong bản ghi có thể ngắn hơn tên người dùng dán vào.
// So với cả hai cách viết và lấy cách khớp hơn, để bài đúng không bị báo "Check this".
function judgeWithSubtitle(
  judge: (ref: ParsedReference, c: Candidate, locale?: Locale) => MatchJudgement,
  ref: ParsedReference,
  c: Candidate,
  cr: Fetched<CrossrefWork>,
  locale: Locale,
): { j: MatchJudgement; match: Candidate } {
  const plain = { j: judge(ref, c, locale), match: c };
  if (plain.j.status === "found" || cr.status !== "ok" || !cr.data.subtitle?.length) return plain;
  const match = { ...c, title: fullTitle(cr.data) || c.title };
  const full = { j: judge(ref, match, locale), match };
  return full.j.status === "found" || full.j.score > plain.j.score ? full : plain;
}

// Chỉ đưa trích dẫn khi chắc đó là bài người dùng nói tới: tên bài khớp (năm hoặc tác giả có thể lệch,
// khi đó trích dẫn này chính là bản sửa đúng). Không đưa cho bài bị rút, thông báo rút bài, hay khi
// DOI trỏ tới bài khác, để không ai chép nhầm trích dẫn của một bài họ chưa đọc.
function withCitation(
  result: RefResult,
  j: MatchJudgement,
  report: Report,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  locale: Locale,
): RefResult {
  const sure = result.status === "found" || (result.status === "check" && j.score >= MATCH_THRESHOLD);
  if (!sure || report.noticeFor) return result;
  return {
    ...result,
    abstract: (result.status === "found" && paperAbstract(report.doi, cr, oa, locale)) || undefined,
    citations: citeAll(report.doi, cr, oa, locale) ?? undefined,
    bibtex: bibtexEntry(report.doi, cr, oa) ?? undefined,
  };
}

const notAsked = (place: string, locale: Locale) =>
  translator(locale)(`${place} did not answer in time, so it was not checked there.`, `${place} không trả lời kịp, nên chưa tra được ở đó.`);

// Mã trong trích dẫn không có ở đâu cả. Chatbot và người gõ tay hay chép sai DOI của một bài có thật, nên tìm tiếp theo tên bài.
// Chỉ nhận khi tên bài, tác giả đầu và năm đều khớp; còn lại thì vẫn là "Not found".
async function lookupByTitle(ref: ParsedReference, missing: RefResult, places: string, locale: Locale, askOpenLibrary: AskOpenLibrary, crossrefUntil: number): Promise<RefResult> {
  const t = translator(locale);
  const id = ref.id!;
  if (!ref.title) return missing;
  const r = await lookupBySearch({ ...ref, id: null }, locale, askOpenLibrary, crossrefUntil);
  if (r.status === "error") {
    const again = t(
      "We also tried to search by title, but the databases did not answer. Check again later.",
      "Mình đã thử tìm theo tên bài nhưng các cơ sở dữ liệu không trả lời. Bạn kiểm tra lại sau nhé.",
    );
    return { ...missing, notes: [...missing.notes, again] };
  }
  if (r.status !== "found" && r.status !== "retracted") return missing;
  // Cơ sở dữ liệu lúc nãy chưa trả lời, giờ tìm theo tên lại ra đúng mã này: mã không sai
  if (r.match && id.kind !== "pmid" && r.match.doi === id.doi) return r;
  const book = r.book && ref.year !== undefined;
  if (!book && !(r.match && sameDetails(ref, r.match))) return missing;

  const code = id.kind === "arxiv" ? t("arXiv ID", "mã arXiv") : id.kind === "pmid" ? t("PubMed ID", "mã PubMed") : "DOI";
  const note = t(
    `${book ? "Book" : "Paper"} found, check the ${code}. The title, first author and year match, but the ${code} in your reference was not found in ${places}.`,
    `Tìm thấy ${book ? "sách" : "bài"}, kiểm tra lại ${code}. Tên, tác giả đầu và năm đều khớp, nhưng ${code} trong trích dẫn không có trong ${places}.`,
  );
  const compare = r.match && compareDetails(ref, r.match);
  if (compare && id.kind === "doi") compare.push({ field: "doi", cited: id.doi, found: r.match!.doi, differs: true });
  return { ...r, raw: ref.raw, status: r.status === "retracted" ? "retracted" : "check", notes: [...r.notes, note], compare, abstract: undefined };
}

async function lookupById(ref: ParsedReference, locale: Locale, askOpenLibrary: AskOpenLibrary, crossrefUntil: number): Promise<RefResult> {
  const t = translator(locale);
  const id = ref.id!;
  let doi: string | undefined;
  let oa: Fetched<OpenAlexWork> | undefined;
  if (id.kind === "pmid") {
    oa = await fetchOpenAlexByPmid(id.pmid);
    if (oa.status === "error") return { raw: ref.raw, status: "error", notes: [] };
    doi = oa.status === "ok" ? bareDoi(oa.data.doi) : undefined;
    if (!doi) {
      const missing: RefResult = {
        raw: ref.raw,
        status: "not_found",
        notes: [
          t(
            `PubMed ID ${id.pmid} was not found with a DOI in the open databases. Check it on PubMed.`,
            `Không tìm thấy DOI của mã PubMed ${id.pmid} trong các cơ sở dữ liệu mở. Bạn kiểm tra trên PubMed nhé.`,
          ),
        ],
      };
      return lookupByTitle(ref, missing, t("the open databases", "các cơ sở dữ liệu mở"), locale, askOpenLibrary, crossrefUntil);
    }
  } else {
    doi = id.doi;
  }
  const [cr, oaData] = await Promise.all([fetchCrossrefWork(doi), oa ?? fetchOpenAlexWork(doi)]);
  const report = buildReport(doi, cr, oaData, { locale });
  if (!report) {
    // OpenAlex gom DOI từ cả Crossref lẫn DataCite, nên OpenAlex trả lời là không có thì đã đủ để báo "Not found" (kèm ghi chú
    // là Crossref chưa trả lời). Ngược lại thì chưa đủ: DOI của arXiv, Zenodo... không bao giờ có trong Crossref.
    if (oaData.status === "error") return { raw: ref.raw, status: "error", notes: [] };
    const silent = cr.status === "error";
    const places = listPlaces(silent ? ["OpenAlex"] : ["Crossref", "OpenAlex"], t("or", "hay"));
    const missing: RefResult = {
      raw: ref.raw,
      status: "not_found",
      notes: [
        t(
          `${id.kind === "doi" ? "This DOI" : id.kind === "arxiv" ? "This arXiv ID" : "This ID"} was not found in ${places}. Check it for typos. If the reference came from an AI chatbot, it may be made up.`,
          `${id.kind === "doi" ? "DOI này" : id.kind === "arxiv" ? "Mã arXiv này" : "Mã này"} không có trong ${places}. Bạn xem có gõ nhầm không. Nếu trích dẫn do chatbot AI viết, mã này có thể không có thật.`,
        ),
        ...(silent ? [notAsked("Crossref", locale)] : []),
      ],
    };
    return lookupByTitle(ref, missing, places, locale, askOpenLibrary, crossrefUntil);
  }
  const { j, match } = judgeWithSubtitle(judgeIdMatch, ref, candidateFrom(report.doi, report, cr, oaData), cr, locale);
  const result = withFlags({ raw: ref.raw, status: j.status, match, notes: j.notes }, report, locale);
  return withCitation(result, j, report, cr, oaData, locale);
}

type AskOpenLibrary = () => Promise<BookResult | null | undefined>;

// Crossref có lúc mất hơn 10 giây cho một lượt tìm. Quá `until` thì thôi không chờ nữa, để danh sách dài kịp giờ
async function searchCrossrefUntil(until: number, query: string): ReturnType<typeof searchCrossref> {
  const late = { status: "error" as const, message: "no time left" };
  const left = until - Date.now();
  if (left <= 0) return late;
  if (left === Infinity) return searchCrossref(query);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<typeof late>((resolve) => {
    timer = setTimeout(resolve, left, late);
  });
  return Promise.race([searchCrossref(query), timeUp]).finally(() => clearTimeout(timer));
}

async function lookupBySearch(ref: ParsedReference, locale: Locale, askOpenLibrary: AskOpenLibrary, crossrefUntil: number): Promise<RefResult> {
  const t = translator(locale);
  const type = sourceType(ref);
  // OpenAlex tìm tốt theo tên bài; Crossref có chế độ tìm theo cả trích dẫn (query.bibliographic)
  // Một lượt tìm trong Crossref mất 3-6 giây và không được gọi nhiều lượt cùng lúc (sources.ts), nên chỉ hỏi khi cần:
  // - OpenAlex đã có kết quả chắc chắn thì thôi
  // - sách, hoặc có thể là sách: hỏi Open Library trước, có đúng cuốn đó thì thôi
  // - trang web: Crossref không ghi trang web, nên OpenAlex đã trả lời là đủ
  // Văn bản pháp luật không có trong các kho bài nghiên cứu, nên không hỏi
  if (type === "law") {
    const { notes, links } = selfCheck(type, ref, locale);
    return { raw: ref.raw, status: "unsupported", notes, links };
  }
  const oa = await searchOpenAlex(ref.title ?? ref.raw);
  const oaHits = oa.status === "ok" ? oa.data : [];
  const certain = oaHits.some((h) => isCertain(ref, h));
  const searched = oa.status === "ok" ? ["OpenAlex"] : [];
  if ((type === "book" || (!type && couldBeBook(ref))) && !certain && !oaHits.some((h) => judgeMatch(ref, h).status === "found")) {
    const book = await askOpenLibrary();
    if (book?.status === "found") return { raw: ref.raw, book: true, ...book };
    if (book !== undefined) searched.push("Open Library");
  }
  const cr: Awaited<ReturnType<typeof searchCrossref>> =
    certain || (type === "website" && oa.status === "ok") ? { status: "missing" } : // OpenAlex không trả lời thì Crossref là nơi duy nhất còn lại, nên chờ hết mức
        await searchCrossrefUntil(oa.status === "ok" ? crossrefUntil : Infinity, ref.raw);
  if (cr.status === "ok") searched.unshift("Crossref");
  if (oa.status === "error" && cr.status === "error") return { raw: ref.raw, status: "error", notes: [] };
  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const h of [...oaHits, ...(cr.status === "ok" ? cr.data : [])]) {
    if (!seen.has(h.doi)) {
      seen.add(h.doi);
      hits.push(h);
    }
  }
  const candidates: Candidate[] = hits.map((h) => ({
    doi: h.doi,
    title: h.title,
    year: h.year,
    firstAuthor: h.firstAuthor,
    vietnameseAuthor: h.vietnameseAuthor,
    plainVietnamese: h.plainVietnamese,
    journal: h.journal,
    type: h.type,
  }));
  const best = candidates
    .map((c) => ({ c, s: scoreCandidate(ref, c) }))
    .sort((a, b) => b.s - a.s)[0]?.c;
  // Chỉ xét loại nguồn SAU khi đã tra: nhiều cuốn sách và báo cáo có trong Crossref, khi đó vẫn báo "Found" như thường
  const first = best ? judgeMatch(ref, best).status : "not_found";
  if (type && !(best && sameSource(ref, best, first, type === "website"))) {
    const { notes, links } = selfCheck(type, ref, locale, searched);
    return { raw: ref.raw, status: "unsupported", notes, links };
  }
  if (!best || first === "not_found") {
    const papers = searched.filter((s) => s !== "Open Library");
    const silent = ["Crossref", "OpenAlex"].filter((s) => !papers.includes(s)).join("");
    return {
      raw: ref.raw,
      status: "not_found",
      notes: [
        t(
          `No paper with this title was found in ${listPlaces(papers, "or")}.`,
          `Không có bài nào mang tên này trong ${listPlaces(papers, "hay")}.`,
        ),
        ...(silent ? [notAsked(silent, locale)] : []),
      ],
    };
  }
  // Kiểm tra rút bài cho bài tìm được
  const [crWork, oaWork] = await Promise.all([fetchCrossrefWork(best.doi), fetchOpenAlexWork(best.doi)]);
  const report = buildReport(best.doi, crWork, oaWork, { locale });
  const { j, match } = judgeWithSubtitle(judgeMatch, ref, best, crWork, locale);
  const result: RefResult = { raw: ref.raw, status: j.status, match, notes: j.notes };
  if (report) return withCitation(withFlags(result, report, locale), j, report, crWork, oaWork, locale);
  // Tìm thấy bài nhưng không lấy được bản ghi: nói rõ là chưa kiểm tra được, đừng để người dùng tưởng là không bị rút
  return {
    ...result,
    notes: [...result.notes, t("We could not check whether this paper was retracted. Try again later.", "Chưa kiểm tra được bài này có bị rút lại không. Bạn thử lại sau nhé.")],
  };
}

// "Not found" chưa chắc là nguồn giả: nói rõ có thể là loại nguồn nào, rồi chỉ cách tự tra.
// Xuống dòng (\n) để web hiện từng bước một; thanh bên Google Docs gộp lại thành một đoạn.
export function withNextStep(result: RefResult, ref: ParsedReference, locale: Locale): RefResult {
  const t = translator(locale);
  const name = ref.title ?? ref.shortName ?? ref.raw.slice(0, 200);
  const links = [{ label: t("Search Google Scholar", "Tìm trên Google Scholar"), url: `https://scholar.google.com/scholar?q=${encodeURIComponent(name)}` }];
  // Nguồn tiếng Việt (nhìn tên bài và nơi đăng, không nhìn tên tác giả): kho dữ liệu thiếu nhiều, nên nói rõ trước khi người dùng nghĩ là bịa
  if (isVietnameseText(ref.title || ref.shortName ? `${name} ${ref.tail ?? ""}` : ref.raw)) {
    return {
      ...result,
      notes: [
        ...result.notes,
        t(
          "Many Vietnamese theses, textbooks and journals are not in these databases, so “not found” does not mean the source is made up. Search the title on Google Scholar or on the journal's website.",
          "Nhiều luận văn, giáo trình và tạp chí Việt Nam không có trong kho dữ liệu này, nên không tìm thấy chưa có nghĩa là bịa. Hãy tìm tên bài trên Google Scholar hoặc trang của tạp chí.",
        ),
        t("If you can't find it anywhere, don't cite it.", "Nếu tìm ở đâu cũng không thấy thì đừng trích dẫn."),
      ],
      links,
    };
  }
  return {
    ...result,
    notes: [
      ...result.notes,
      t(
        "It may be a book, a report or a Vietnamese-language source that these databases do not list.",
        "Có thể đây là sách, báo cáo hoặc nguồn tiếng Việt mà các cơ sở dữ liệu này không có.",
      ),
      [
        t("How to look it up yourself:", "Cách tự tra:"),
        t("1. Search the title on Google Scholar.", "1. Tìm tên bài trên Google Scholar."),
        t(
          "2. Book or report: search a library catalogue or the publisher's website.",
          "2. Sách hoặc báo cáo: tìm trong danh mục thư viện hoặc trang của nơi xuất bản.",
        ),
        t(
          "3. Vietnamese source: search the website of the journal or university.",
          "3. Nguồn tiếng Việt: tìm trên trang của tạp chí hoặc trường đại học.",
        ),
        ...(ref.id ? [] : [t("4. If the source has a DOI, add it and check again.", "4. Nếu nguồn có DOI, thêm DOI rồi kiểm tra lại.")]),
      ].join("\n"),
      t("If you can't find it anywhere, don't cite it.", "Nếu tìm ở đâu cũng không thấy thì đừng trích dẫn."),
    ],
    links,
  };
}

// Sách mà Crossref và OpenAlex không có, hoặc chỉ có bản ghi không khớp hẳn: hỏi thêm Open Library.
// Không thấy ở đó thì giữ nguyên kết quả cũ, vì Open Library cũng thiếu nhiều sách.
async function withOpenLibrary(result: RefResult, ref: ParsedReference, askOpenLibrary: AskOpenLibrary): Promise<RefResult> {
  if (ref.id || result.status === "found" || result.status === "retracted") return result;
  const sure = sourceType(ref) === "book";
  if (!sure && !(result.status === "not_found" && couldBeBook(ref))) return result;
  const book = await askOpenLibrary();
  // Cả hai nơi đều chỉ khớp một phần thì giữ bản ghi Crossref, vì bản ghi đó có sẵn trích dẫn để chép
  if (!book || (result.status === "check" && book.status === "check")) return result;
  return { raw: ref.raw, book: true, ...book };
}

// Trang web và báo cáo có link: mở link xem trang có cùng tên không
// "check" = chỉ thấy một bài gần giống ở nơi khác, nên trang có thật ở đúng link thì đáng tin hơn
function withPage(result: RefResult, page: PageResult | undefined, pageLinks: RefResult["links"]): RefResult {
  if (!page || (result.status === "check" && !page.found)) return result;
  if (page.found) return { raw: result.raw, status: "found", page: true, notes: [page.note], links: pageLinks };
  return { ...result, notes: [page.note, ...result.notes] };
}

/**
 * `crossrefUntil`: sau thời điểm này không tìm trong Crossref nữa, nếu OpenAlex đã trả lời.
 * `webPages`: mở link của trang web để so tên trang. Thanh bên Google Docs chưa bật, vì bản đã cài chưa nói với người dùng điều này.
 */
export async function lookupReference(ref: ParsedReference, locale: Locale = "en", crossrefUntil = Infinity, webPages = false): Promise<RefResult> {
  // Hỏi Open Library nhiều nhất một lần cho mỗi trích dẫn
  let asked: ReturnType<AskOpenLibrary> | undefined;
  const askOpenLibrary = () => (asked ??= findBook(ref, sourceType(ref) === "book", locale));
  const type = sourceType(ref);
  // Hỏi cùng lúc với OpenAlex để không phải chờ thêm
  // Không chắc là loại gì mà có link tới một trang thường thì cũng mở thử: trang có đúng tên đó là bằng chứng rõ nhất
  const asksPage = webPages && !ref.id && (type === "website" || type === "report" || (!type && Boolean(webLink(ref))));
  const page = asksPage ? findPage(ref, locale) : undefined;
  try {
    const looked = ref.id ? await lookupById(ref, locale, askOpenLibrary, crossrefUntil) : await lookupBySearch(ref, locale, askOpenLibrary, crossrefUntil);
    const result = await withOpenLibrary(looked, ref, askOpenLibrary);
    const known = page && (result.status === "unsupported" || result.status === "check" || result.status === "not_found") ? withPage(result, await page, selfCheck("website", ref, locale).links) : result;
    return known.status === "not_found" ? withNextStep(known, ref, locale) : withCompare(known, ref);
  } catch {
    return { raw: ref.raw, status: "error", notes: [] };
  }
}
