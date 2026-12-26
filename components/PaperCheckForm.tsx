// Ô nhập DOI / tên bài báo của Paper Check. Dùng ở trang chủ và trang /tools/paper-check.
import Form from "next/form";
import Link from "@/components/SiteLink";
import { MAX_QUERY_LENGTH } from "@/lib/paper-check/doi";
import { localePath, translator, type Translate } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";

const examples = (t: Translate) => [
  { q: "10.1038/nature14539", text: t("A highly cited journal article", "Bài tạp chí được trích dẫn nhiều") },
  { q: "10.1101/2020.04.14.20062463", text: t("A preprint", "Một preprint") },
  { q: "arXiv:1706.03762", text: t("An arXiv ID", "Một mã arXiv") },
  { q: "10.1016/S0140-6736(97)11096-0", text: t("A retracted paper", "Một bài đã bị rút lại") },
];

export async function PaperCheckForm({
  defaultValue = "",
  showExamples = true,
  id = "pc-q",
}: {
  defaultValue?: string;
  showExamples?: boolean;
  id?: string;
}) {
  const locale = await getLocale();
  const t = translator(locale);
  return (
    <>
      <Form action={localePath(locale, "/tools/paper-check")} className="pc-form">
        <label htmlFor={id} className="sr-only">
          {t("DOI, arXiv ID, PubMed ID or paper title", "DOI, mã arXiv, mã PubMed hoặc tên bài")}
        </label>
        <input
          id={id}
          name="q"
          className="search"
          defaultValue={defaultValue}
          maxLength={MAX_QUERY_LENGTH}
          placeholder={t("DOI, arXiv ID, PMID or paper title", "DOI, mã arXiv, PMID hoặc tên bài")}
          required
          autoComplete="off"
        />
        <button className="btn" type="submit">
          {t("Check paper", "Kiểm tra bài")}
        </button>
      </Form>
      {showExamples ? (
        <p className="meta pc-examples">
          <span>{t("Try:", "Thử với:")}</span>
          {examples(t).map((e) => (
            <Link key={e.q} className="chip sm" href={`/tools/paper-check?q=${encodeURIComponent(e.q)}`}>
              {e.text}
            </Link>
          ))}
        </p>
      ) : null}
    </>
  );
}
