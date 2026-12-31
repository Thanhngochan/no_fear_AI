// Tác giả đầu của một bản ghi Crossref/OpenAlex, để so với tác giả trong trích dẫn (references.ts).
import type { CrossrefPerson, OpenAlexWork } from "./sources";
import { cleanText } from "./text";
import { plainVietnameseName, readVietnameseNames, type RawName } from "./vietnamese";

// vietnameseAuthor = tên đầy đủ, chỉ có khi là tên người Việt: khi đó so cả tên, không chỉ so họ
// plainVietnamese = cả tên, khi có thể là tên người Việt viết không dấu: chỉ dùng khi so họ không khớp
export type FirstAuthor = { firstAuthor?: string; vietnameseAuthor?: string; plainVietnamese?: string };

type Authorship = NonNullable<OpenAlexWork["authorships"]>[number];

export const crossrefName = (p: CrossrefPerson): RawName => ({ given: cleanText(p.given), family: cleanText(p.family) });
// OpenAlex chỉ có tên đầy đủ trong một ô
export const openAlexName = (a: Authorship): RawName => ({ family: cleanText(a.author?.display_name) });

function read(names: RawName[], title: string | null | undefined, plain: string | undefined): FirstAuthor {
  const name = readVietnameseNames(names, cleanText(title))[0];
  if (!name) {
    const plainVietnamese = plainVietnameseName(names[0]);
    return plainVietnamese ? { firstAuthor: plain, plainVietnamese } : { firstAuthor: plain };
  }
  return { firstAuthor: name.sure ? name.family : plain, vietnameseAuthor: name.full };
}

export function crossrefFirstAuthor(authors: CrossrefPerson[] | undefined, title: string | undefined): FirstAuthor {
  const a = authors?.[0];
  return read((authors ?? []).map(crossrefName), title, a ? cleanText(a.family ?? a.name) || undefined : undefined);
}

// Chỉ lấy họ cho gọn, giống kết quả Crossref. Thường là từ cuối, nhưng có bản ghi viết họ trước: "Brown, Tom B.", "Brown T B"
function surname(name: string | undefined): string | undefined {
  if (!name) return undefined;
  const words = (name.includes(",") && name.split(",")[0].trim() ? name.split(",")[0] : name).trim().split(/\s+/);
  while (words.length > 1 && /^(?:\p{Lu}\.?){1,2}$/u.test(words[words.length - 1])) words.pop();
  return words.at(-1) || undefined;
}

export function openAlexFirstAuthor(authorships: Authorship[] | undefined, title: string | null | undefined): FirstAuthor {
  const names = (authorships ?? []).map(openAlexName);
  return read(names, title, surname(names[0]?.family));
}
