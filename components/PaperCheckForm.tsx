// Ô nhập DOI / tên bài báo của Paper Check. Dùng ở trang chủ và trang /tools/paper-check.
import Form from "next/form";
import Link from "next/link";
import { MAX_QUERY_LENGTH } from "@/lib/paper-check/doi";

export const PAPER_CHECK_EXAMPLES = [
  { q: "10.1038/nature14539", text: "A highly cited journal article" },
  { q: "10.1101/2020.04.14.20062463", text: "A preprint" },
  { q: "arXiv:1706.03762", text: "An arXiv ID" },
  { q: "10.1016/S0140-6736(97)11096-0", text: "A retracted paper" },
];

export function PaperCheckForm({
  defaultValue = "",
  showExamples = true,
  id = "pc-q",
}: {
  defaultValue?: string;
  showExamples?: boolean;
  id?: string;
}) {
  return (
    <>
      <Form action="/tools/paper-check" className="pc-form">
        <label htmlFor={id} className="sr-only">
          DOI, arXiv ID, PubMed ID or paper title
        </label>
        <input
          id={id}
          name="q"
          className="search"
          defaultValue={defaultValue}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="DOI, arXiv ID, PMID or paper title"
          required
          autoComplete="off"
        />
        <button className="btn" type="submit">
          Check paper
        </button>
      </Form>
      {showExamples ? (
        <p className="meta pc-examples">
          <span>Try:</span>
          {PAPER_CHECK_EXAMPLES.map((e) => (
            <Link key={e.q} className="chip sm" href={`/tools/paper-check?q=${encodeURIComponent(e.q)}`}>
              {e.text}
            </Link>
          ))}
        </p>
      ) : null}
    </>
  );
}
