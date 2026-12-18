// Kiểm tra cả danh sách tài liệu tham khảo: dán danh sách, mỗi trích dẫn được tra như Paper Check.
import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { ReferenceCheckForm } from "@/components/ReferenceCheckForm";

// Một danh sách 25 trích dẫn cần vài chục lượt gọi API: cho phép tối đa 60 giây
export const maxDuration = 60;

export const metadata: Metadata = pageMeta({
  title: "Reference Check: are these references real?",
  description:
    "Paste a reference list and see which references exist, which were retracted, and which may be made up by an AI chatbot.",
  path: "/tools/reference-check",
});

export default function ReferenceCheckPage() {
  return (
    <div className="band wide pc">
      <Link className="back" href="/tools/paper-check">
        ← Paper Check
      </Link>
      <h1 className="ft">Reference Check</h1>
      <p className="lead">
        Got a reference list from an AI chatbot, or checking your own assignment? Paste it below. Each reference is
        looked up in Crossref and OpenAlex: does it exist, does the DOI match the title, and was it retracted?
      </p>
      <ReferenceCheckForm />
      <section className="box guard pc-limits">
        <h2>How to read the results</h2>
        <ul>
          <li>
            <strong>Found</strong>: a paper with this title, year and first author exists. It does not prove the paper
            says what it is cited for.
          </li>
          <li>
            <strong>Check this</strong>: something differs, for example the year, the first author, or the DOI points
            to a different paper. Compare the details yourself.
          </li>
          <li>
            <strong>Not found</strong>: no matching paper in Crossref or OpenAlex. AI chatbots often invent references
            like this. Books, reports and web pages are often missing from these databases too, so check those by hand.
          </li>
          <li>
            <strong>Retracted</strong>: the paper was withdrawn by its journal. Do not cite it as evidence.
          </li>
        </ul>
        <p className="meta">
          The references you paste are sent to Crossref and OpenAlex to search for them. This site does not store them.
        </p>
      </section>
    </div>
  );
}
