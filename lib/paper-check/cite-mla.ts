// Viết trích dẫn kiểu MLA 9 cho danh mục "Works Cited".
// Thứ tự các phần: Tác giả. "Tên bài." Tạp chí hoặc sách, người biên tập, lần xuất bản, vol., no., nhà xuất bản, năm, trang, DOI.
// Nguồn của từng quy tắc (MLA Style Center, trang của chính MLA, và Purdue OWL):
//   et al. từ 3 tác giả        https://style.mla.org/same-author-different-coauthors/
//   dấu phẩy trước et al.      https://style.mla.org/commas-with-et-al/
//   DOI có https://doi.org/    https://style.mla.org/page-range-and-doi/
//   gạch nối trong số trang    https://style.mla.org/dashes-in-mla-style/
//   225–50, không phải 225–250 https://owl.purdue.edu/owl/research_and_citation/mla_style/mla_formatting_and_style_guide/mla_works_cited_page_basic_format.html
//   không ghi "n.d."           https://style.mla.org/placeholders/
//   không ghi số bài           https://style.mla.org/journals-with-article-numbers/
//   Oxford UP, "and" thay "&"  https://style.mla.org/closer-look-at-mla-style/ , https://style.mla.org/names-of-publishers/
//   tổ chức tự xuất bản        https://style.mla.org/source-with-no-author/
//   luận văn                   https://style.mla.org/citing-dissertations/
//   lặp lại tên tác giả        https://style.mla.org/accessibility-em-dashes-in-entries/ (cho phép ghi lại tên thay vì "———")
// Chỉ dùng dữ liệu trong Source. Thiếu phần nào thì bỏ phần đó và ghi rõ trong `notes`, không tự điền.
import type { Translate } from "../i18n";
import { mergeParts, type Citation, type CitePart } from "./cite-parts";
import { ordinal, type Person, type Source } from "./cite-source";
import { thesisType } from "./cite-apa";
import { venueCase } from "./text";
import { titleCase } from "./title-case";

// ---------- Tên người ----------

// "Jr." có dấu phẩy đứng trước, số La Mã thì không: "Martin L. King, Jr.", "John D. Rockefeller IV"
const withSuffix = (name: string, suffix: string | undefined) => (suffix ? `${name}${/^[IVX]+$/.test(suffix) ? " " : ", "}${suffix}` : name);

// Chữ viết tắt có dấu chấm: "J A" và "JA" -> "J. A.", "Aidan N" -> "Aidan N."
const isInitials = (given: string) => given.split(/[\s.-]+/).filter(Boolean).every((w) => /^\p{Lu}{1,3}$/u.test(w));
const givenName = (given: string) =>
  (isInitials(given) ? given.replace(/\p{Lu}(?=\p{Lu})/gu, "$& ") : given).replace(/(?<![\p{L}\p{N}'’])\p{Lu}(?![\p{L}\p{N}.'’])/gu, "$&.");

function forward(p: Person): string {
  if (!p.given) return p.family;
  return withSuffix(p.surnameFirst ? `${p.family} ${p.given}` : `${givenName(p.given)} ${p.family}`, p.suffix);
}

// Chỉ đảo tên người đầu. Tên vốn để họ đứng trước ("Trần Hoàng Long") thì không đảo, không thêm dấu phẩy
const isInverted = (p: Person) => Boolean(p.given) && !p.surnameFirst;
const lead = (p: Person) => (isInverted(p) ? [p.family, givenName(p.given!), p.suffix].filter(Boolean).join(", ") : forward(p));

export function mlaAuthors(people: Person[]): string {
  if (!people.length) return "";
  const comma = isInverted(people[0]) ? "," : "";
  if (people.length > 2) return `${lead(people[0])}${comma} et al.`;
  if (people.length === 2) return `${lead(people[0])}${comma} and ${forward(people[1])}`;
  return lead(people[0]);
}

const editedBy = (people: Person[]) =>
  `edited by ${people.length > 2 ? `${forward(people[0])} et al.` : people.map(forward).join(" and ")}`;

// ---------- Trang, nhà xuất bản ----------

// "436-444" -> "pp. 436–44". Từ 100 trở lên, số sau chỉ ghi phần khác đi, ít nhất hai chữ số
export function mlaPages(pages: string): string {
  if (pages.includes(",")) return `pp. ${pages.split(/[-,]/)[0].trim()}+`; // trang không liền nhau
  const [from, to] = pages.split("-");
  if (!to || to === from) return `p. ${from}`;
  let end = to;
  if (/^\d{3,}$/.test(from) && /^\d+$/.test(to) && from.length === to.length) {
    let same = 0;
    while (from[same] === to[same]) same++;
    end = to.slice(Math.min(same, to.length - 2));
  }
  return `pp. ${from}–${end}`;
}

// "Oxford University Press" -> "Oxford UP", "University of Chicago Press" -> "U of Chicago P"
const shortUniversity = (name: string) => name.replace(/\bUniversity\b/g, "U");
export function mlaPublisher(name: string): string {
  const plain = name
    .replace(/\s*\([^)]*\)\s*$/, "") // "Cambridge University Press (CUP)"
    .replace(/,?\s+(?:Inc|Incorporated|Ltd|Limited|LLC|Corp|Corporation|Company)\b\.?(?=\s*$)/i, "")
    .replace(/\s*&\s*/g, " and ");
  if (/\bUniversity\b/.test(plain) && /\bPress\b/.test(plain)) {
    return shortUniversity(plain.replace(/\bUniversity Press\b/g, "UP")).replace(/\bPress\b/g, "P");
  }
  return plain;
}

// ---------- Viết trích dẫn ----------

const stop = (s: string) => (/[.?!…]["'”’]*$/.test(s) ? s : `${s}.`);
const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const same = (a: string | undefined, b: string | undefined) => Boolean(a && b) && letters(a!) === letters(b!);

// Tên bài nằm trong ngoặc kép, nên ngoặc kép có sẵn bên trong đổi thành ngoặc đơn
const innerQuotes = (s: string) => s.replace(/"([^"]*)"/g, "‘$1’").replace(/“/g, "‘").replace(/”/g, "’");
// Dấu chấm nằm trong mọi dấu ngoặc: “The Meaning of ‘Sleep.’”
const quoted = (title: string) => {
  const inside = innerQuotes(title);
  return `“${/[^.?!]’$/.test(inside) && inside.includes("‘") ? inside.replace(/’$/, ".’") : stop(inside)}”`;
};

export function writeMla(s: Source, t: Translate): Citation {
  const missing: string[] = [];
  const need = (value: unknown, en: string, vi: string) => {
    if (!value) missing.push(t(en, vi));
  };

  const edited = s.kind === "book" && !s.authors.length && s.editors.length > 0;
  let people = edited ? s.editors : s.authors;
  // Tổ chức vừa là tác giả vừa là nhà xuất bản: bỏ tác giả, tên sách đứng đầu
  const selfPublished = people.length === 1 && !people[0].given && (s.kind === "book" || s.kind === "thesis") && same(people[0].family, s.publisher);
  if (selfPublished) people = [];
  else need(people.length, "author", "tác giả");

  const { text: title, recased, unsure } = titleCase(s.title, s.language);
  const standalone = s.kind === "book" || s.kind === "thesis"; // in nghiêng; bài nằm trong tạp chí, sách, arXiv thì để trong ngoặc kép
  const publisher = s.publisher && mlaPublisher(s.publisher);
  const edition = s.edition && s.edition !== "1" ? `${ordinal(s.edition)} ed.` : undefined;
  const year = s.year ? String(s.year) : undefined;
  const pages = s.pages && mlaPages(s.pages);

  // Các phần sau tên bài, nối nhau bằng dấu phẩy
  const rest: CitePart[] = [];
  const add = (text: string | undefined, italic = false) => {
    if (text) rest.push(...(rest.length ? [{ text: ", " }] : []), { text, italic });
  };
  let ending = ""; // luận văn: trường và loại luận văn đứng sau dấu chấm

  switch (s.kind) {
    case "journal":
      add(s.container && venueCase(s.container), true);
      add(s.volume && `vol. ${s.volume}`);
      add(s.issue && `no. ${s.issue}`);
      add(year);
      need(s.container, "journal name", "tên tạp chí");
      need(s.volume, "volume number", "số tập (vol.)");
      need(s.issue, "issue number", "số báo (no.)");
      break;
    case "chapter":
    case "conference":
      add(s.container && (s.kind === "chapter" ? titleCase(s.container, s.language).text : venueCase(s.container)), true);
      add(s.editors.length ? editedBy(s.editors) : undefined);
      add(edition);
      add(publisher);
      add(year);
      if (s.kind === "chapter") {
        need(s.container, "book title", "tên sách");
        need(s.editors.length, "book editors", "người biên tập sách");
      } else need(s.container, "proceedings title", "tên kỷ yếu hội nghị");
      need(publisher, "publisher", "nhà xuất bản");
      break;
    case "book":
      add(edition);
      add(publisher);
      add(year);
      need(publisher, "publisher", "nhà xuất bản");
      break;
    case "thesis": {
      add(year);
      // Chỉ ghi "PhD" khi cơ sở dữ liệu ghi rõ, vì còn các bằng tiến sĩ khác (EdD, DBA)
      const isPhd = /ph\.?\s?d|d\.?\s?phil|doctor of philosophy/i.test(s.degree ?? "");
      const type = isPhd ? "PhD dissertation" : thesisType(s.degree);
      const school = s.container ?? s.publisher;
      ending = ` ${school ? `${shortUniversity(school)}, ${isPhd ? type : type.toLowerCase()}` : type}.`;
      need(school, "university", "tên trường");
      need(type !== "Thesis", "type of thesis (for example “PhD dissertation”)", "loại luận văn (ví dụ “PhD dissertation”)");
      break;
    }
    case "preprint":
      add(s.container ? venueCase(s.container) : publisher, true);
      add(year);
      need(s.container ?? publisher, "name of the preprint site", "tên trang đăng preprint");
      break;
  }
  need(year, "year", "năm");
  if (["journal", "chapter", "conference"].includes(s.kind)) {
    add(pages);
    if (!s.article) need(pages, "page numbers", "số trang");
  }
  need(s.doi, "DOI (or the web address, if you read it online)", "DOI (hoặc địa chỉ web, nếu bạn đọc bản online)");

  const link = s.doi && `https://doi.org/${s.doi}`;
  if (s.kind !== "thesis") add(link || undefined);
  if (rest.length) rest.push({ text: "." });
  if (ending) rest.push({ text: ending }, ...(link ? [{ text: ` ${link}.` }] : []));

  // ---------- Ghi chú ----------
  const notes: string[] = [];
  if (missing.length) notes.push(t(
    `Missing from the database: ${missing.join(", ")}. This is left out, not guessed. Add it if the source has it.`,
    `Cơ sở dữ liệu còn thiếu: ${missing.join(", ")}. Trích dẫn để trống phần này, không tự điền. Nguồn có thì bạn thêm vào.`,
  ));
  notes.push(...s.notes);
  // Người nào có tên hiện trong trích dẫn thì mới nhắc
  const shown = [...people, ...(s.kind === "chapter" || s.kind === "conference" ? s.editors : [])];
  if ((people.length > 2 ? [people[0]] : people).some((p) => p.given && isInitials(p.given))) notes.push(t(
    "The database has only initials for a first name. MLA uses the name as printed on the source, so write it in full if the source does.",
    "Cơ sở dữ liệu chỉ có chữ viết tắt của tên tác giả. MLA ghi tên đúng như trên bài, nên bài ghi tên đầy đủ thì bạn viết đầy đủ.",
  ));
  if (s.article && !pages) notes.push(t(
    "This journal gives articles a number instead of pages. MLA leaves that number out.",
    "Tạp chí này đánh số bài thay cho số trang. MLA không ghi số bài.",
  ));
  if (recased) notes.push(t(
    "This title is in capitals in the database and was changed automatically. Check the capital letters on names and acronyms.",
    "Tên bài trong cơ sở dữ liệu viết hoa hết nên được đổi tự động. Bạn xem lại chữ hoa ở tên riêng và chữ viết tắt.",
  ));
  if (unsure.length) notes.push(t(
    `Check ${unsure.map((w) => `“${w}”`).join(", ")} in the title. MLA writes it small as a preposition and with a capital in other uses.`,
    `Bạn xem lại ${unsure.map((w) => `“${w}”`).join(", ")} trong tên bài. MLA viết thường khi là giới từ, viết hoa trong các trường hợp khác.`,
  ));
  if (shown.some((p) => p.given && /^\p{Lu}{4,}$/u.test(p.family))) notes.push(t(
    "Some surnames are in capitals in the database. Change them to normal case.",
    "Một số họ trong cơ sở dữ liệu viết hoa toàn bộ. Bạn đổi lại thành viết thường bình thường.",
  ));

  // ---------- Ghép lại ----------
  const who = `${mlaAuthors(people)}${edited && people.length ? (people.length > 1 ? ", editors" : ", editor") : ""}`;
  const parts: CitePart[] = [
    ...(who ? [{ text: `${stop(who)} ` }] : []),
    ...(standalone ? [{ text: title, italic: true }, { text: stop(title).slice(title.length) }] : [{ text: quoted(title) }]),
    ...(rest.length ? [...(rest[0].text.startsWith(" ") ? [] : [{ text: " " }]), ...rest] : []),
  ];

  // Xếp theo họ và tên tác giả, rồi tên bài (bỏ a, an, the ở đầu). MLA không xếp theo năm
  const plainTitle = letters(title.replace(/^(?:a|an|the)\s+/i, "")) || title;
  const name = (p: Person) => `${letters(p.family)} ${letters(p.given ?? "")}`.trim();
  // Số ở giữa để cùng tác giả đầu thì bài viết một mình đứng trước, rồi tới hai tác giả, rồi et al.
  const others = people.length > 2 ? "2" : people.length === 2 ? `1 ${name(people[1])}` : "0";
  const sort = [...(people.length ? [name(people[0]), others] : []), plainTitle].join("  ");

  const surnames = people.map((p) => p.family);
  const short = title.split(/:\s/)[0];
  const cited = !people.length ? (standalone ? short : `“${innerQuotes(short)}”`) : surnames.length > 2 ? `${surnames[0]} et al.` : surnames.join(" and ");
  return { doi: s.doi, parts: mergeParts(parts), sort, inText: `(${cited})`, notes };
}
