// Gọi các nguồn dữ liệu mở (chỉ chạy trên server):
// - Crossref: thông tin xuất bản, thông báo rút bài/đính chính (gồm dữ liệu Retraction Watch)
// - OpenAlex: số trích dẫn, tạp chí, trạng thái preprint, cờ "is_retracted"
// - Open Library: sách (open-library.ts)
// Khoá OpenAlex (miễn phí) đặt trong biến môi trường OPENALEX_API_KEY, không bao giờ gửi xuống trình duyệt.
import { doiPath } from "./doi";
import { crossrefFirstAuthor, openAlexFirstAuthor, type FirstAuthor } from "./first-author";
import { pacer, type Pace } from "./pace";
import { cleanText } from "./text";

const CROSSREF = "https://api.crossref.org";
const OPENALEX = "https://api.openalex.org";
const OPEN_LIBRARY = "https://openlibrary.org";
const TIMEOUT_MS = 8000;
// Tìm theo tên trong Crossref thường mất 3-8 giây, có lúc hơn 12 giây
const CROSSREF_SEARCH_TIMEOUT_MS = 12_000;
// Tra một DOI thì nhanh nên chờ thêm được một lần nữa; tìm theo tên thì chậm, chỉ thử lại một lần
const RETRY_AFTER_MS = [1500];
const WORK_RETRY_AFTER_MS = [1500, 3000];
// Kết quả của cùng một DOI được giữ 1 ngày để đỡ gọi API lặp lại
const REVALIDATE_SECONDS = 60 * 60 * 24;

// Giới hạn của Crossref (tra ngày 2026-12-27). Có email liên hệ (CROSSREF_MAILTO) thì được vào nhóm "polite", nhanh hơn:
//   số lượt cùng lúc: 1, polite 3   https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/
//   tìm kiếm: 1 lượt mỗi giây, polite 3; tra một DOI: 5 lượt mỗi giây, polite 10
//   https://community.crossref.org/t/refining-rest-api-limits-for-improved-stability-and-reliability/16137
// Khoảng cách để rộng hơn giới hạn một chút, vì các lượt gọi tới nơi không đều nhau.
const polite = Boolean(process.env.CROSSREF_MAILTO);
const CROSSREF_SEARCH_GAP = polite ? 380 : 1100;
const CROSSREF_WORK_GAP = polite ? 120 : 230;
const crossrefPace = pacer({ concurrent: polite ? 3 : 1, maxWait: 25_000 });
// Open Library: 1 lượt mỗi giây khi không gửi email liên hệ (https://openlibrary.org/developers/api)
const OPEN_LIBRARY_GAP = 1100;
const openLibraryPace = pacer({ concurrent: 1, maxWait: 20_000 });

export type DateParts = { "date-parts"?: (number | null)[][] };

export type CrossrefUpdate = {
  DOI?: string;
  type?: string;
  label?: string;
  source?: string;
  updated?: DateParts;
};

export type CrossrefPerson = { given?: string; family?: string; name?: string; suffix?: string };

export type CrossrefRelationItem = { id?: string; "id-type"?: string };

export type CrossrefWork = {
  DOI: string;
  title?: string[];
  type?: string;
  subtype?: string;
  publisher?: string;
  "container-title"?: string[];
  institution?: { name?: string }[]; // với preprint: tên máy chủ preprint, ví dụ medRxiv
  ISSN?: string[];
  issued?: DateParts;
  published?: DateParts;
  author?: CrossrefPerson[];
  // Các trường dưới đây dùng để viết trích dẫn (cite-source.ts)
  editor?: CrossrefPerson[];
  subtitle?: string[];
  volume?: string;
  issue?: string;
  page?: string;
  "article-number"?: string;
  "published-print"?: DateParts;
  "edition-number"?: string;
  "publisher-location"?: string;
  degree?: string[];
  language?: string; // "en", "vi"... do nhà xuất bản gửi, có khi thiếu
  "is-referenced-by-count"?: number;
  "updated-by"?: CrossrefUpdate[];
  "update-to"?: CrossrefUpdate[];
  relation?: Record<string, CrossrefRelationItem[] | undefined>;
  funder?: { name?: string }[];
  URL?: string;
  abstract?: string; // JATS XML, chỉ có khi nhà xuất bản gửi lên
};

export type OpenAlexSource = {
  display_name?: string;
  type?: string;
  is_core?: boolean;
  is_in_doaj?: boolean;
  is_oa?: boolean;
  host_organization_name?: string | null;
  issn_l?: string | null;
};

export type OpenAlexLocation = {
  version?: string | null;
  is_published?: boolean;
  landing_page_url?: string | null;
  pdf_url?: string | null;
  license?: string | null; // ví dụ "cc-by", null khi không rõ
  source?: OpenAlexSource | null;
};

export type OpenAlexWork = {
  id?: string;
  doi?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  language?: string | null;
  type?: string;
  is_retracted?: boolean;
  is_paratext?: boolean;
  cited_by_count?: number;
  fwci?: number | null;
  citation_normalized_percentile?: {
    value?: number;
    is_in_top_1_percent?: boolean;
    is_in_top_10_percent?: boolean;
  } | null;
  primary_location?: OpenAlexLocation | null;
  best_oa_location?: OpenAlexLocation | null;
  open_access?: { is_oa?: boolean; oa_url?: string | null } | null;
  authorships?: { author?: { display_name?: string } }[];
  biblio?: { volume?: string | null; issue?: string | null; first_page?: string | null; last_page?: string | null } | null;
  funders?: { display_name?: string }[];
  abstract_inverted_index?: Record<string, number[]> | null; // từng từ kèm các vị trí của nó
};

export type SearchHit = FirstAuthor & {
  doi: string;
  title: string;
  journal?: string;
  year?: number;
  type?: string;
};

// "ok" = có dữ liệu, "missing" = nguồn trả lời nhưng không có bài này, "error" = không gọi được
export type Fetched<T> = { status: "ok"; data: T } | { status: "missing" } | { status: "error"; message: string };

function crossrefHeaders(): HeadersInit {
  // Crossref đề nghị ghi tên ứng dụng và email liên hệ để được xếp vào nhóm "polite"
  const mailto = process.env.CROSSREF_MAILTO;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.no-fear.dev";
  return {
    "User-Agent": `NoFearAI-PaperCheck/1.0 (${site}/tools/paper-check${mailto ? `; mailto:${mailto}` : ""})`,
  };
}

function openAlexHeaders(): HeadersInit {
  const key = process.env.OPENALEX_API_KEY;
  return key ? { Authorization: `Bearer ${key}` } : {};
}

async function getJson<T>(url: string, headers: HeadersInit, pace?: { by: Pace; gap: number; timeout?: number; retryAfter?: number[] }): Promise<Fetched<T>> {
  // Thời gian chờ chỉ tính từ lúc thật sự gọi, không tính lúc xếp hàng
  const call = () =>
    fetch(url, {
      headers: { Accept: "application/json", ...headers },
      signal: AbortSignal.timeout(pace?.timeout ?? TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
  const send = () => (pace ? pace.by(pace.gap, call) : call());
  try {
    let res = await send();
    // 429 = gọi quá nhanh (một server khác của web cũng đang gọi): nghỉ một nhịp rồi thử lại
    for (const wait of pace ? (pace.retryAfter ?? RETRY_AFTER_MS) : []) {
      if (res.status !== 429) break;
      await new Promise((resolve) => setTimeout(resolve, wait));
      res = await send();
    }
    if (res.status === 404) return { status: "missing" };
    if (!res.ok) return { status: "error", message: `HTTP ${res.status}` };
    return { status: "ok", data: (await res.json()) as T };
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return { status: "error", message: timedOut ? "timed out" : "network error" };
  }
}

export async function fetchCrossrefWork(doi: string): Promise<Fetched<CrossrefWork>> {
  const r = await getJson<{ message?: CrossrefWork }>(`${CROSSREF}/works/${doiPath(doi)}`, crossrefHeaders(), {
    by: crossrefPace,
    gap: CROSSREF_WORK_GAP,
    retryAfter: WORK_RETRY_AFTER_MS,
  });
  if (r.status !== "ok") return r;
  return r.data.message ? { status: "ok", data: r.data.message } : { status: "missing" };
}

export async function fetchOpenAlexWork(doi: string): Promise<Fetched<OpenAlexWork>> {
  return getJson<OpenAlexWork>(`${OPENALEX}/works/doi:${doiPath(doi)}`, openAlexHeaders());
}

// Tra bài theo mã PubMed (PMID) để lấy DOI, rồi kiểm tra như bình thường
export async function fetchOpenAlexByPmid(pmid: string): Promise<Fetched<OpenAlexWork>> {
  return getJson<OpenAlexWork>(`${OPENALEX}/works/pmid:${encodeURIComponent(pmid)}`, openAlexHeaders());
}

// DOI trong bản ghi OpenAlex là link đầy đủ (https://doi.org/...): chỉ giữ phần mã, viết thường
export function bareDoi(doi: string | null | undefined): string | undefined {
  return doi ? doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase() : undefined;
}

// Tìm bài theo tên: lấy vài kết quả gần nhất từ OpenAlex (có cả arXiv, xếp theo độ liên quan)
// và Crossref, bỏ trùng DOI, để người dùng tự chọn đúng bài.
export async function searchByTitle(query: string): Promise<Fetched<SearchHit[]>> {
  const [oa, cr] = await Promise.all([searchOpenAlex(query), searchCrossref(query)]);
  if (oa.status !== "ok" && cr.status !== "ok") return oa.status === "error" ? oa : cr;
  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const h of [...(oa.status === "ok" ? oa.data : []), ...(cr.status === "ok" ? cr.data : [])]) {
    if (seen.has(h.doi)) continue;
    seen.add(h.doi);
    hits.push(h);
  }
  return { status: "ok", data: hits.slice(0, 6) };
}

export async function searchCrossref(query: string): Promise<Fetched<SearchHit[]>> {
  const params = new URLSearchParams({
    "query.bibliographic": query,
    rows: "4",
    select: "DOI,title,container-title,issued,author,type",
  });
  const r = await getJson<{ message?: { items?: CrossrefWork[] } }>(
    `${CROSSREF}/works?${params}`,
    crossrefHeaders(),
    { by: crossrefPace, gap: CROSSREF_SEARCH_GAP, timeout: CROSSREF_SEARCH_TIMEOUT_MS },
  );
  if (r.status !== "ok") return r;
  const hits = (r.data.message?.items ?? [])
    .filter((w) => w.DOI && w.title?.[0])
    .map((w) => ({
      doi: w.DOI.toLowerCase(),
      title: cleanText(w.title![0]),
      journal: cleanText(w["container-title"]?.[0]) || undefined,
      year: w.issued?.["date-parts"]?.[0]?.[0] ?? undefined,
      ...crossrefFirstAuthor(w.author, w.title![0]),
      type: w.type,
    }));
  return { status: "ok", data: hits };
}

export async function searchOpenAlex(query: string): Promise<Fetched<SearchHit[]>> {
  const params = new URLSearchParams({
    search: query,
    per_page: "4",
    select: "doi,display_name,publication_year,primary_location,authorships,type",
  });
  const r = await getJson<{ results?: OpenAlexWork[] }>(`${OPENALEX}/works?${params}`, openAlexHeaders());
  if (r.status !== "ok") return r;
  const hits = (r.data.results ?? [])
    .filter((w) => w.doi && w.display_name)
    .map((w) => ({
      doi: w.doi!.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").toLowerCase(),
      title: cleanText(w.display_name),
      journal: cleanText(w.primary_location?.source?.display_name) || undefined,
      year: w.publication_year ?? undefined,
      ...openAlexFirstAuthor(w.authorships, w.display_name),
      type: w.type,
    }));
  return { status: "ok", data: hits };
}

export type OpenLibraryBook = {
  key: string; // "/works/OL17075811W"
  title: string;
  subtitle?: string;
  author_name?: string[];
  first_publish_year?: number;
  publish_year?: number[];
};

export async function searchOpenLibrary(title: string, author: string): Promise<Fetched<OpenLibraryBook[]>> {
  const params = new URLSearchParams({
    title,
    author,
    limit: "10",
    fields: "key,title,subtitle,author_name,first_publish_year,publish_year",
  });
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.no-fear.dev";
  const r = await getJson<{ docs?: OpenLibraryBook[] }>(
    `${OPEN_LIBRARY}/search.json?${params}`,
    { "User-Agent": `NoFearAI-ReferenceCheck/1.0 (${site}/tools/reference-check)` },
    { by: openLibraryPace, gap: OPEN_LIBRARY_GAP },
  );
  if (r.status !== "ok") return r;
  return { status: "ok", data: (r.data.docs ?? []).filter((b) => b.title && /^\/works\/OL\w+$/.test(b.key)) };
}
