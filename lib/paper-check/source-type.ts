// Nhận ra sách, chương sách, báo cáo và trang web trong danh sách tài liệu tham khảo.
// Crossref và OpenAlex không có đủ các loại này, nên "không tìm thấy" không nói lên điều gì về chúng.
//
// Nguyên tắc: chỉ nhận khi có dấu hiệu rõ ràng. Một bài báo bịa mà bị nhận nhầm thành sách thì công cụ
// bỏ lọt đúng thứ nó phải bắt. Vì vậy:
//  - có dấu hiệu của bài báo (tên tạp chí, số tập, số trang, link nhà xuất bản tạp chí...) thì không nhận;
//  - trích dẫn có DOI, arXiv hay PMID thì không nhận: mã đó tra được, không có nghĩa là không tồn tại;
//  - không chắc thì trả về null, và kết quả vẫn là "Not found".
import { translator, type Locale } from "../i18n";
import type { ParsedReference } from "./references";

export type SourceType = "book" | "chapter" | "report" | "website" | "law";

// ---------- Nhà xuất bản sách và tổ chức ----------

const KNOWN_PUBLISHERS = [
  "Academic Press", "Addison[- ]Wesley", "Allen (?:& Unwin|Lane)", "American Psychiatric (?:Association|Publishing)",
  "American Psychological Association", "Bantam", "Blackwell", "Bloomsbury(?: Academic)?", "Cengage(?: Learning)?", "Crown", "Doubleday",
  "Edward Elgar", "Elsevier", "Farrar,? Straus,? (?:and|&) Giroux", "Hachette", "Harper(?:Collins| & Row| Perennial| Business)?",
  "Harvill Secker", "Heinemann", "Houghton Mifflin(?: Harcourt)?", "John Wiley(?: (?:&|and) Sons)?", "Jossey[- ]Bass", "(?:Alfred A\\. ?)?Knopf",
  "Kogan Page", "Lippincott Williams (?:&|and) Wilkins", "Little,? Brown(?: and Company)?", "Macmillan(?: Education| Learning)?",
  "McGraw[- ]Hill(?: Education)?", "O[’']Reilly(?: Media)?", "Palgrave(?: Macmillan)?", "Pearson(?: Education| Australia)?",
  "Pelican", "Penguin(?: Books| Random House| Classics| Press)?", "Picador", "Prentice[- ]Hall", "Random House", "Riverhead",
  "Routledge", "Secker (?:&|and) Warburg", "Rowman (?:&|and) Littlefield", "SAGE(?: Publications)?", "Sage(?: Publications)?", "Scribner", "Simon (?:&|and) Schuster",
  "Springer(?: Nature| International Publishing)?", "Taylor (?:&|and) Francis", "Vintage", "Viking", "W\\.? ?W\\.? Norton(?: (?:&|and) Company)?",
  "Norton", "Wadsworth", "Wiley(?:[- ]Blackwell)?", "Wolters Kluwer(?: Health)?", "Worth(?: Publishers)?",
].join("|");
const WORD = String.raw`\p{Lu}[\p{L}'’.\-]*`;
// "Oxford University Press", "Guilford Press", "Dover Publications"... nhưng không phải báo và tạp chí:
// "Associated Press", "Nature Publishing Group", "London Review of Books"
const ANY_PUBLISHER = String.raw`(?!Associated|Nature|[^.:;]*\bReview of)(?:The )?${WORD}(?: (?:${WORD}|&|and|of|for)){0,4} (?:Press|Publishers|Publishing(?: House| Group| Company)?|Publications|Books|Verlag)`;
const PUBLISHER = String.raw`(?:(?:${KNOWN_PUBLISHERS})|${ANY_PUBLISHER}|(?:NXB|Nxb|Nhà xuất bản|Nhà Xuất Bản) [\p{L} ]{2,40})(?:,? (?:Inc|Ltd|Co|LLC)\.?)?`;

const KNOWN_ORGS = [
  "World Health Organization", "WHO", "OECD", "Organisation for Economic Co-operation and Development", "UNESCO", "UNICEF",
  "United Nations", "World Bank(?: Group)?", "International Monetary Fund", "IMF", "World Economic Forum", "European Union",
  "International Labou?r Organi[sz]ation", "Australian Government", "Centers for Disease Control and Prevention", "McKinsey(?: & Company| Global Institute)?",
  "Deloitte(?: Insights)?", "PwC", "KPMG", "Gartner", "RAND(?: Corporation)?", "Productivity Commission",
  // Nhiều tổ chức đứng tên là "United Nations ... Programme/Fund"
  String.raw`United Nations [\p{L} ,]{3,60}`,
].join("|");
// "Department of Health", "Australian Bureau of Statistics", "Pew Research Center", "Grattan Institute", "Bộ Y tế"
const ANY_ORG = String.raw`(?:(?:${WORD} ){0,3}(?:Department|Ministry|Office|Bureau) (?:of|for) [\p{L}' ,&]{3,70}|(?:${WORD} |of |and |for |on |the ){1,7}(?:Department|Commission|Council|Institute|Institution|Agency|Foundation|Authority|Research Cent(?:er|re))|(?:Bộ|Tổng cục|Ủy ban|Uỷ ban) [\p{L} ]{2,60})`;
const ORG = String.raw`(?:The |the )?(?:${KNOWN_ORGS}|${ANY_ORG})(?: \(\p{Lu}{2,10}\))?`;

const PLACE = String.raw`\p{Lu}[\p{L} .,'’\-]{1,40}`;
const only = (name: string) => new RegExp(String.raw`^(?:${PLACE}: ?)?${name}(?:, ${PLACE})?$`, "u");
const ONLY_PUBLISHER = only(PUBLISHER);
const ONLY_ORG = only(ORG);
const ENDS_WITH_PUBLISHER = new RegExp(String.raw`(?:^|[.,:] )${PUBLISHER}(?:, ${PLACE})?$`, "u");
const ORG_AUTHOR = new RegExp(String.raw`^${ORG}$`, "u");

const EDITION = /\b(?:\d{1,2}(?:st|nd|rd|th)(?: \p{L}+)?|rev(?:ised)?\.?(?:,? (?:and|&) \p{L}+)?|international|global) (?:ed\b\.?|edn\b\.?|edition\b)|\btái bản lần/iu;
const ISBN = /\bISBN(?:-1[03])?:?\s*((?:97[89][- ]?)?(?:\d[- ]?){9}[\dXx])\b/i;

// ---------- Tách tên sách kiểu Harvard không ngoặc ----------

const HARVARD_STOP = new RegExp(String.raw`^(?:${PUBLISHER}|${ORG}|.*\b\d{1,2}(?:st|nd|rd|th) edn?\b.*|(?:viewed|accessed)\b.*)$`, "u");

// UNSW và nhiều trường viết sách là "Kahneman, D 2011, Thinking, fast and slow, Penguin, London": tên sách in nghiêng,
// dán vào ô chữ thì mất chữ nghiêng. Tên sách là phần trước nhà xuất bản, số lần tái bản hoặc ngày xem.
export function harvardItalicTitle(rest: string): string | undefined {
  const parts = rest.replace(/[\s.<>]+$/, "").split(/,\s+/);
  const at = parts.findIndex((p, i) => i > 0 && HARVARD_STOP.test(p.trim()));
  return at > 0 ? parts.slice(0, at).join(", ") : undefined;
}

// ---------- Dấu hiệu của bài báo ----------

const JOURNAL =
  /\b(?:journals?|proceedings|proc|transactions|conference|symposium|congress|workshop|advances in|magazine|preprints?|arxiv|biorxiv|medrxiv|ssrn|working papers?|discussion papers?|doi|advance online|in press|dissertation|thesis)\b|tạp chí|kỷ yếu|hội thảo|luận [vá]n/iu;
// Cũng hay là tên tạp chí, nhưng có trang web thật mang tên như vậy ("MIT Technology Review")
const JOURNAL_LIKE = /\b(?:reviews?|bulletin|quarterly|letters|annals|archives|acta)\b/i;
// Số tập, số kỳ, số trang: "12(3)", "vol. 12", "2020;382:727", "45, 201–209", "pp. 1–9", "e1234"
const VOLUME = /\bvol(?:ume|s)?\b\.?\s*\d|\bno\.?\s*\d|\bissue\s*\d|\d\s*\(\s*\d|;\s*\d|\d\s*:\s*[\de]|\bpp?\.?\s*\d|,\s*\d{1,5}\s*(?:,|$)|\d\s*[-–—]\s*\d|\be\d{3,}|\barticle\s*\d/i;

// Trang của nhà xuất bản tạp chí và kho bài nghiên cứu: link tới đây nghĩa là trích dẫn một bài báo
const PAPER_HOST =
  /(?:^|\.)(?:sciencedirect|springer|springeropen|biomedcentral|wiley|tandfonline|sagepub|jstor|nature|science|sciencemag|cell|thelancet|bmj|nejm|jamanetwork|frontiersin|mdpi|plos|plosone|hindawi|emerald|emeraldinsight|ieee|acm|aps|acs|rsc|iop|oup|cambridge|lww|karger|apa|psycnet|researchgate|academia|semanticscholar|ssrn|arxiv|biorxiv|medrxiv|osf|philpapers|proquest|ebscohost|doaj|scielo|europepmc|core|doi|openreview|neurips|nips|aclweb|aclanthology|pnas|royalsocietypublishing|annualreviews|elifesciences|ncbi\.nlm\.nih|pubmed|eric\.ed|scholar\.google)\.[a-z.]{2,10}$/i;
const PAPER_PATH = /journal|\/(?:doi|pii|toc|abs|fulltext|proceedings)\//i;

// ---------- Đọc đoạn sau tên ----------

const MONTH = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?`;
const DATE = String.raw`(?:\d{1,2} ${MONTH},? \d{4}|${MONTH} \d{1,2},? \d{4}|\d{1,2}[/.-]\d{1,2}[/.-]\d{4}|\d{4}-\d\d-\d\d)`;
const SEEN_ON = new RegExp(String.raw`(?:\b(?:retrieved|accessed|viewed)(?: on)?|truy cập(?: ngày| lần cuối)?):? ${DATE}(?:,? from)?`, "iu");
// APA ghi đủ ngày cho báo, blog, trang web: "(2023, March 14)". Hội nghị ghi khoảng ngày "(2021, March 3–10)" nên không khớp.
const DAY_IN_YEAR = new RegExp(String.raw`\(\d{4}[a-z]?, (?:${MONTH} \d{1,2}|\d{1,2} ${MONTH})\)`, "i");
const NO_DATE = /\(n\.?\s?d\.?\)/i;

export function firstUrl(raw: string): URL | null {
  const m = raw.match(/https?:\/\/[^\s<>"“”]+/i);
  try {
    return m ? new URL(m[0].replace(/[).,;\]]+$/, "")) : null;
  } catch {
    return null;
  }
}

const letters = (s: string) => s.normalize("NFKD").replace(/[^\p{L}\p{N} ]/gu, "").toLowerCase().replace(/^the /, "");

// Tên nơi đăng có phải là tên của trang web trong link không: "BBC News" và bbc.com, "World Health Organization" và who.int
function namesHost(name: string, host: string): boolean {
  const words = letters(name).split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  const whole = words.join("");
  const initials = words.filter((w) => !/^(?:of|the|and|for|in|on)$/.test(w)).map((w) => w[0]).join("");
  return host
    .toLowerCase()
    .split(".")
    .slice(0, -1)
    .some((label) => {
      const l = label.replace(/-/g, "");
      return l.length >= 3 && l !== "www" && (l === whole || l === initials || (words[0] === l && words.length <= 3) || (whole.length >= 6 && l.includes(whole)) || (l.length >= 8 && whole.includes(l)));
    });
}

const PUBLIC_HOST = /(?:^|\.)(?:gov|gov\.[a-z]{2}|gc\.ca|govt\.nz|europa\.eu|who\.int|un\.org|unesco\.org|unicef\.org|oecd\.org|worldbank\.org|imf\.org|ilo\.org|wikipedia\.org|youtube\.com)$/i;

// Đọc phần sau tên một lần, dùng cho cả sourceType và couldBeBook. null = có dấu hiệu của bài báo
function readTail(ref: ParsedReference) {
  if (ref.id || ref.tail === undefined || /\bdoi\b/i.test(ref.raw)) return null;
  const url = firstUrl(ref.raw);
  if (url && (PAPER_HOST.test(url.hostname) || PAPER_PATH.test(url.hostname + url.pathname))) return null;

  const seenOn = SEEN_ON.test(ref.raw);
  // Bỏ những con số không phải số tập hay số trang: ngày truy cập, ISBN, năm, số báo cáo
  const reportNo = /[([][^()[\]]*\b(?:report|publication|document|catalogue|cat\.)(?: (?:no|number)\b\.? ?[\w./-]*)?[^()[\]]*[)\]]/i;
  const isReport = reportNo.test(ref.tail);
  const edition = EDITION.test(ref.tail);
  let tail = ref.tail
    .replace(SEEN_ON, " ")
    .replace(ISBN, " ")
    .replace(reportNo, " ")
    .replace(/\((?:original work published|first published)[^)]*\)/i, " ")
    .replace(/\((?:[^()]*, trans\.?[^()]*|vols?\.? ?\d+(?: ?[-–] ?\d+)?)\)/giu, " ")
    .replace(new RegExp(String.raw`\([^()]*(?:${EDITION.source})[^()]*\)`, "giu"), " ")
    .replace(new RegExp(EDITION, "giu"), " ")
    .replace(/\b(?:retrieved|available)(?: from| at)?:?(?=[\s<]*$)/i, " ")
    .replace(/[,;:]?\s*\(?\b(?:19|20)\d\d\b[a-z]?\)?/g, " ")
    .replace(/[<>]/g, " ");
  tail = tidy(tail);

  // "The Wall Street Journal" là báo, không phải tạp chí nghiên cứu
  const signals = tail.replace(/\bWall Street Journal\b/, " ").replace(/\bHarvard Business Review Press\b/, " ");
  // "(Doctoral dissertation, ...)" và "[Paper presentation]" có khi còn dính ở cuối tên
  if (JOURNAL.test(signals) || JOURNAL.test(ref.title?.match(/\([^()]*\)$/)?.[0] ?? "")) return null;
  return { url, seenOn, isReport, edition, tail, signals };
}

// Không đủ dấu hiệu để gọi là sách (nhà xuất bản lạ, hoặc không ghi), nhưng cũng không có dấu hiệu của bài báo:
// "Freire, P. (2000). Pedagogy of the oppressed. Continuum." Đáng hỏi Open Library trước khi báo "Not found".
export function couldBeBook(ref: ParsedReference): boolean {
  const read = readTail(ref);
  return Boolean(read && !read.url && !ref.quoted && !VOLUME.test(read.signals) && !JOURNAL_LIKE.test(read.signals) && !/\. \p{L}/u.test(read.tail));
}

/** Link trong trích dẫn, khi không có dấu hiệu nào cho thấy đó là link của một bài nghiên cứu. */
export const webLink = (ref: ParsedReference): URL | null => readTail(ref)?.url ?? null;

// Số hiệu văn bản pháp luật Việt Nam: "43/2019/QH14", "99/2019/NĐ-CP", "22/2021/TT-BGDĐT"
const VN_LAW = /(?<![\d/])\d{1,4}\/(?:19|20)\d\d\/(?:QH\d{1,2}|UBTVQH\d{1,2}|NĐ-CP|(?:TT|TTLT|QĐ|NQ|CT)-\p{Lu}[\p{Lu}\d-]*)(?![\p{L}\d])/u;
// "[Video]", "[TED talk]": APA ghi rõ đây không phải bài báo
const MEDIA = /\[(?:(?:online |youtube )?video|ted talk|film|podcast[^\]]*|audio podcast[^\]]*|tweet|infographic|webinar|blog post)\]/i;

/** Loại nguồn của một trích dẫn, hoặc null khi đó là bài báo hay khi không chắc. */
export function sourceType(ref: ParsedReference): SourceType | null {
  if (!ref.id && VN_LAW.test(ref.raw)) return "law";
  const read = readTail(ref);
  if (!read) return null;
  const { url, seenOn, isReport, edition, tail, signals } = read;

  // Chương sách: "In J. Smith (Ed.), Handbook of ... (pp. 1–20). Routledge"
  if (/(?:^|[\s,.])in:? .*(?:\((?:eds?|chủ biên)\.?\)|\beds?\b\.?,)/iu.test(tail)) {
    const noPages = tidy(tail.replace(/[,;:]?\s*\(?\bpp?\.?\s*\d+(?:\s*[-–—]\s*\d+)?\)?/gi, " "));
    if (VOLUME.test(noPages)) return null;
    // Nhà xuất bản lạ thì phải có số trang và đúng một tên sau tên sách: "(Ed.), Handbook of theory (pp. 241–258). Greenwood"
    const oneNameAfter = noPages !== tail && /\((?:eds?|chủ biên)\.?\), [^.]+\. \p{Lu}[\p{L}&' -]{2,40}$/iu.test(noPages);
    if (ENDS_WITH_PUBLISHER.test(noPages) || oneNameAfter) return "chapter";
    // Bách khoa toàn thư trên mạng: "In E. N. Zalta (Ed.), The Stanford Encyclopedia of Philosophy. https://plato.stanford.edu/..."
    return url && /encyclop(?:a)?edia/i.test(tail) ? "website" : null;
  }
  if (VOLUME.test(signals)) return null;

  // Tên trong ngoặc kép là bài báo, chương sách hoặc trang web, không phải cả cuốn sách
  if (!ref.quoted) {
    if (ONLY_PUBLISHER.test(tail)) return "book";
    // Có "(3rd ed.)" hay ISBN thì là sách, kể cả khi không biết nhà xuất bản, miễn là phía sau không còn tên nào khác nữa
    if ((edition || ISBN.test(ref.raw)) && !/\. \p{L}/u.test(tail)) return "book";
  }

  const orgAuthor = ORG_AUTHOR.test(ref.before ?? "");
  if (isReport && (orgAuthor || !tail || ONLY_ORG.test(tail) || ONLY_PUBLISHER.test(tail))) return "report";
  if (!ref.quoted && !(url && seenOn) && ONLY_ORG.test(tail)) return "report";
  if (orgAuthor && !tail && (!url || /\.pdf$/i.test(url.pathname))) return "report";

  if (url) {
    const host = url.hostname;
    const named = namesHost(tail, host);
    // Tổ chức đăng trên chính trang của mình: "OpenAI. (2022). Introducing ChatGPT. https://openai.com/..."
    // Có khi ghi thêm tên của phần đó: "Mozilla. (2024). JavaScript. MDN Web Docs. https://developer.mozilla.org/..."
    const ownSite = namesHost(ref.before ?? "", host);
    // Tên nơi đăng trùng tên miền thì chưa đủ, vì tạp chí nghiên cứu cũng vậy; link báo điện tử thường có ngày: /2023/04/06/
    const datedNews = named && /\/20\d\d\/\d{1,2}\//.test(url.pathname);
    if (JOURNAL_LIKE.test(signals) && !named) return null;
    if (ownSite || MEDIA.test(ref.raw) || datedNews || seenOn || DAY_IN_YEAR.test(ref.raw) || NO_DATE.test(ref.raw) || (PUBLIC_HOST.test(host) && (!tail || orgAuthor || /^in:? wikipedia$/i.test(tail)))) return "website";
  }
  return null;
}

function tidy(s: string): string {
  return s
    .replace(/\(\s*[,;.]*\s*\)/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/([.,;:])(?:\s*[.,;:])+/g, "$1")
    .replace(/^[\s.,;:'"’”*_]+|[\s.,;:*_]+$/g, "");
}

// ---------- Cách tự kiểm tra ----------

export type SelfCheck = { sourceType: SourceType; notes: string[]; links: { label: string; url: string }[] };

// ["Crossref", "OpenAlex", "Open Library"] -> "Crossref, OpenAlex or Open Library"
export function listPlaces(places: string[], or: string): string {
  return places.length > 1 ? `${places.slice(0, -1).join(", ")} ${or} ${places.at(-1)}` : places.join("");
}

/** `searched` = những nơi đã thật sự tra được, để không nói "không thấy trong Crossref" khi Crossref không trả lời. */
export function selfCheck(type: SourceType, ref: ParsedReference, locale: Locale, searched = ["Crossref", "OpenAlex", "Open Library"]): SelfCheck {
  const t = translator(locale);
  const url = firstUrl(ref.raw);
  const name = ref.title ?? ref.shortName ?? ref.raw.slice(0, 200);
  const isbn = ref.raw.match(ISBN)?.[1].replace(/[- ]/g, "");
  const q = encodeURIComponent(isbn ?? name);
  const what = {
    book: t("This looks like a book.", "Đây có vẻ là một cuốn sách."),
    chapter: t("This looks like a chapter in a book.", "Đây có vẻ là một chương trong sách."),
    report: t("This looks like a report.", "Đây có vẻ là một báo cáo."),
    website: t("This looks like a web page or news story.", "Đây có vẻ là một trang web hoặc bài trên báo."),
    law: t("This looks like a Vietnamese law or regulation.", "Đây có vẻ là một văn bản pháp luật."),
  }[type];
  const how = {
    book: t(
      "Check it yourself: search for the title in a library catalogue, then compare the author, year and publisher.",
      "Cách tự kiểm tra: tìm tên sách trong danh mục thư viện, rồi so tác giả, năm và nhà xuất bản.",
    ),
    chapter: t(
      "Check it yourself: find the book first, then look for this chapter and its author in the table of contents.",
      "Cách tự kiểm tra: tìm cuốn sách trước, rồi xem mục lục có chương này và đúng tác giả này không.",
    ),
    report: t(
      "Check it yourself: find the report on the website of the organisation that published it, then compare the title and year.",
      "Cách tự kiểm tra: tìm báo cáo trên trang của tổ chức đã xuất bản, rồi so tên và năm.",
    ),
    website: t(
      "Check it yourself: open the link, then see if the page exists and if its title, author and date match.",
      "Cách tự kiểm tra: mở link, xem trang có tồn tại không, và tên, tác giả, ngày đăng có khớp không.",
    ),
    law: t(
      "Check it yourself: search for its number in a legal database, then see if the name matches and if it is still in force.",
      "Cách tự kiểm tra: tìm số hiệu trong cơ sở dữ liệu pháp luật, xem tên có khớp không và văn bản còn hiệu lực không.",
    ),
  }[type];
  const links = url
    ? [{ label: t(`Open the link (${url.hostname.replace(/^www\./, "")})`, `Mở link (${url.hostname.replace(/^www\./, "")})`), url: url.href }]
    : [];
  if (type === "book" || type === "chapter") {
    links.push(
      { label: t("Search Google Books", "Tìm trên Google Books"), url: `https://www.google.com/search?tbm=bks&q=${q}` },
      { label: t("Search library catalogues (WorldCat)", "Tìm trong danh mục thư viện (WorldCat)"), url: `https://search.worldcat.org/search?q=${q}` },
    );
  } else if (type === "law") {
    const number = ref.raw.match(VN_LAW)?.[0] ?? name;
    links.push({ label: t("Search the web for this number", "Tìm số hiệu này trên Google"), url: `https://www.google.com/search?q=${encodeURIComponent(`"${number}"`)}` });
  } else if (type === "report") {
    links.push({ label: t("Search the web for this title", "Tìm tên này trên Google"), url: `https://www.google.com/search?q=${encodeURIComponent(`"${name}"`)}` });
  }
  return {
    sourceType: type,
    notes: [
      `${what} ${
        type === "book"
          ? t(
              `It was not found in ${listPlaces(searched, "or")}, but these do not list every book, so we cannot tell if it is real. AI chatbots can make up books too.`,
              `Không thấy cuốn này trong ${listPlaces(searched, "hay")}, nhưng các nơi này không có đủ mọi cuốn sách, nên mình không biết nó có thật hay không. Chatbot AI cũng có thể tạo ra sách không có thật.`,
            )
          : t(
              "Crossref and OpenAlex do not list all sources of this type, so we cannot tell if it is real. AI chatbots can make up sources like this too.",
              "Crossref và OpenAlex không có đủ loại nguồn này, nên mình không biết nó có thật hay không. Chatbot AI cũng có thể tạo ra nguồn loại này mà không có thật.",
            )
      }`,
      how,
    ],
    links,
  };
}
