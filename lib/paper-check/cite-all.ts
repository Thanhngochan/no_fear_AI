// Viết một nguồn theo mọi kiểu trích dẫn. Chỉ dùng bản ghi của Crossref/OpenAlex, không dùng chữ người dùng dán vào, không dùng AI.
import { translator, type Locale, type Translate } from "../i18n";
import { writeApa } from "./cite-apa";
import { writeHarvard } from "./cite-harvard";
import { writeMla } from "./cite-mla";
import type { Citation } from "./cite-parts";
import { readSource, type Source } from "./cite-source";
import { STYLE_IDS, type StyleId } from "./cite-styles";
import type { CrossrefWork, Fetched, OpenAlexWork } from "./sources";

const WRITERS: Record<StyleId, (source: Source, t: Translate) => Citation> = {
  apa: writeApa,
  mla: writeMla,
  harvard: writeHarvard,
};

export type Citations = Record<StyleId, Citation>;

// null = loại tài liệu này chưa viết trích dẫn tự động được (ví dụ dataset)
export function cite(
  style: StyleId,
  doi: string,
  cr: Fetched<CrossrefWork>,
  oa: Fetched<OpenAlexWork>,
  locale: Locale = "en", // chỉ đổi ngôn ngữ của ghi chú; trích dẫn luôn theo mẫu tiếng Anh
): Citation | null {
  const t = translator(locale);
  const source = readSource(doi, cr, oa, t);
  return source && WRITERS[style](source, t);
}

export function citeAll(doi: string, cr: Fetched<CrossrefWork>, oa: Fetched<OpenAlexWork>, locale: Locale): Citations | null {
  const t = translator(locale);
  const source = readSource(doi, cr, oa, t);
  return source && (Object.fromEntries(STYLE_IDS.map((id) => [id, WRITERS[id](source, t)])) as Citations);
}
