// Tra sách trong Open Library (openlibrary.org, của Internet Archive), khi Crossref và OpenAlex không có cuốn đó.
// Có trong Open Library, đúng tên và đúng tác giả: sách có thật. KHÔNG có ở đó thì không nói lên điều gì, vì kho này
// cũng thiếu nhiều sách: khi đó trả về null và kết quả vẫn là "We can't check this type here".
import { translator, type Locale } from "../i18n";
import { MATCH_THRESHOLD, normalizeTitle, titleSimilarity } from "./match";
import { yearsMatch, type Compared, type ParsedReference } from "./references";
import type { SelfCheck } from "./source-type";
import { searchOpenLibrary, type OpenLibraryBook } from "./sources";

export type BookResult = { status: "found" | "check"; notes: string[]; links: SelfCheck["links"]; compare?: Compared[] };

const EDITION_IN_TITLE = /[,\s(]+(?:\w+|\d+(?:st|nd|rd|th)) edition\)?$/i;
const mainPart = (title: string) => title.split(/\s*:\s+/)[0];

// Open Library ghi tên đầy đủ ("Yuval Noah Harari"), trích dẫn chỉ có họ, có khi họ đứng trước ("Nguyễn Văn Tuấn")
function hasAuthor(book: OpenLibraryBook, author: string): boolean {
  const name = normalizeTitle(author);
  return Boolean(name) && (book.author_name ?? []).some((a) => ` ${normalizeTitle(a)} `.includes(` ${name} `));
}

// "same" = khớp cả tên; "no_subtitle" = Open Library chỉ ghi tên chính; "other_subtitle" = tên chính giống, phụ đề khác
type TitleMatch = "same" | "no_subtitle" | "other_subtitle" | null;
function compareTitle(cited: string, book: OpenLibraryBook): TitleMatch {
  const title = (book.title ?? "").replace(EDITION_IN_TITLE, "");
  const full = book.subtitle ? `${title}: ${book.subtitle}` : title;
  const citedMain = mainPart(cited);
  if (titleSimilarity(cited, full) >= MATCH_THRESHOLD) return "same";
  const sameMain = normalizeTitle(citedMain) === normalizeTitle(mainPart(title));
  if (!sameMain) return null;
  if (citedMain === cited) return "same"; // trích dẫn chỉ ghi tên chính
  return full === mainPart(title) ? "no_subtitle" : "other_subtitle";
}

// Phụ đề khác xếp trước "không ghi phụ đề": Open Library hay có thêm một mục trùng, thiếu phụ đề, của cùng cuốn sách.
// Nếu lấy mục thiếu đó thì một phụ đề bịa sẽ lọt qua.
const RANK = { same: 0, other_subtitle: 1, no_subtitle: 2 };
// Tên chính quá chung ("Psychology") mà không so được phụ đề thì chưa chắc là cuốn này
const MIN_WORDS_WITHOUT_SUBTITLE = 3;

/** So trích dẫn với các cuốn Open Library trả về. `sure` = trích dẫn rõ ràng là sách. */
export function judgeBook(ref: ParsedReference, books: OpenLibraryBook[], sure: boolean, locale: Locale = "en"): BookResult | null {
  const t = translator(locale);
  const cited = ref.title ?? ref.shortName;
  const author = bookAuthor(ref);
  if (!cited || !author) return null;
  const same = books
    .map((book) => ({ book, title: compareTitle(cited, book), score: titleSimilarity(cited, book.title) }))
    .filter((x): x is { book: OpenLibraryBook; title: keyof typeof RANK; score: number } => x.title !== null && hasAuthor(x.book, author))
    .sort((a, b) => RANK[a.title] - RANK[b.title] || b.score - a.score);
  if (!same.length) return null;

  // Open Library hay tách các lần tái bản của một cuốn thành nhiều mục, nên gộp năm của mọi mục khớp như nhau
  const equal = same.filter((x) => x.title === same[0].title);
  const hasYear = (b: OpenLibraryBook) => (b.publish_year ?? []).some((y) => yearsMatch(ref.year, y));
  const { book, title } = equal.find((x) => hasYear(x.book)) ?? equal[0];
  const years = [...new Set(equal.flatMap((x) => x.book.publish_year ?? []))].sort((a, b) => a - b);
  const yearOk = !ref.year || !years.length || equal.some((x) => hasYear(x.book));

  const name = book.subtitle ? `${book.title}: ${book.subtitle}` : book.title;
  const by = (book.author_name ?? []).slice(0, 3).join(", ");
  const first = book.first_publish_year;
  const listed = t(
    `Open Library lists this book: ${name}, by ${by}${first ? `, first published in ${first}` : ""}.`,
    `Open Library có cuốn này: ${name}, tác giả ${by}${first ? `, xuất bản lần đầu năm ${first}` : ""}.`,
  );
  const links = [{ label: t("See it on Open Library", "Xem trên Open Library"), url: `https://openlibrary.org${book.key}` }];

  const range = years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : years[0]?.toString();
  const compare: Compared[] = [
    { field: "title", cited, found: name, differs: title === "other_subtitle" },
    { field: "author", cited: author, found: by, differs: false },
    { field: "year", cited: ref.year?.toString(), found: range, differs: !yearOk },
  ];

  const mainWords = normalizeTitle(mainPart(cited)).split(" ").length;
  // Trích dẫn không rõ là sách (nhà xuất bản lạ): chỉ nhận khi đúng cả tên, tác giả và năm, và tên không quá chung
  const sameBook = title === "same" && mainWords >= MIN_WORDS_WITHOUT_SUBTITLE && equal.some((x) => hasYear(x.book));
  if (!sure && !sameBook) {
    return {
      status: "check",
      notes: [
        listed,
        t(
          "If this book is your source, compare the publisher and year. If you meant a journal article, we did not find one with this title.",
          "Nếu nguồn của bạn là cuốn sách này, bạn so nhà xuất bản và năm. Nếu bạn định trích một bài báo thì mình không thấy bài nào mang tên này.",
        ),
      ],
      links,
      compare,
    };
  }
  const notes = [listed];
  if (title === "no_subtitle") {
    notes.push(t("Open Library does not give the subtitle, so check that part yourself.", "Open Library không ghi phụ đề, nên bạn tự xem lại phần đó."));
  } else if (title === "other_subtitle") {
    notes.push(t("The subtitle differs from the one in your reference.", "Phụ đề khác với phụ đề trong trích dẫn của bạn."));
  }
  if (!yearOk) {
    notes.push(
      t(
        `Open Library has no edition from ${ref.year} (it lists ${range}). Its records have gaps, so check the year in the book.`,
        `Open Library không có bản in năm ${ref.year} (chỉ có ${range}). Kho này còn thiếu dữ liệu, nên bạn xem lại năm ghi trong sách.`,
      ),
    );
  }
  notes.push(
    t(
      "APA, MLA, Harvard and Zotero references are not made for books found this way. Take the details from the book itself.",
      "Sách tìm được bằng cách này chưa có trích dẫn APA, MLA, Harvard hay file Zotero. Bạn lấy thông tin từ chính cuốn sách nhé.",
    ),
  );
  // Tên chính hai từ ("Competitive advantage") thì phải đúng cả năm mới tin; một từ ("Psychology") thì không bao giờ
  const mainOk = mainWords >= MIN_WORDS_WITHOUT_SUBTITLE || (mainWords === 2 && equal.some((x) => hasYear(x.book)));
  const titleOk = title === "same" || (title === "no_subtitle" && mainOk);
  return yearOk && titleOk ? { status: "found", notes, links } : { status: "check", notes, links, compare };
}

// Họ tác giả đầu, hoặc cả tên khi tác giả là tổ chức hay tên viết liền ("Nguyễn Văn Tuấn")
function bookAuthor(ref: ParsedReference): string | undefined {
  if (ref.firstAuthor) return ref.firstAuthor;
  const name = ref.before?.replace(/\s*\((?:eds?|chủ biên)\.?$/i, "").trim();
  return name && name.split(/\s+/).length <= 8 && !/[,;&]/.test(name) ? name : undefined;
}

/** null = đã hỏi mà không có cuốn khớp (hoặc không đủ thông tin để hỏi); undefined = Open Library không trả lời. */
export async function findBook(ref: ParsedReference, sure: boolean, locale: Locale): Promise<BookResult | null | undefined> {
  const cited = ref.title ?? ref.shortName;
  const author = bookAuthor(ref);
  if (!cited || !author) return null;
  // Chỉ tìm bằng tên chính: nhiều mục trong Open Library không có phụ đề
  const books = await searchOpenLibrary(mainPart(cited), author);
  return books.status === "ok" ? judgeBook(ref, books.data, sure, locale) : undefined;
}
