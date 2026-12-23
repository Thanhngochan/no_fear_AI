// Danh sách công cụ nhỏ của blog
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tools",
  description: "Small, free tools for reading research with a clear head.",
};

const TOOLS = [
  {
    href: "/tools/paper-check",
    name: "Paper Check",
    blurb: "Paste a DOI or a paper title. Get a plain-English report on retractions, peer review, the journal, citations and funding.",
    spine: "s-research",
  },
  {
    href: "/tools/reference-check",
    name: "Reference Check",
    blurb: "Paste a whole reference list. See which references exist, which were retracted, and which may be made up by an AI chatbot. Copy a Harvard reference for the real ones.",
    spine: "s-ai-learning",
  },
];

export default function ToolsPage() {
  return (
    <div className="band">
      <div className="fhead">
        <div>
          <h1 className="ft">Tools</h1>
          <p className="meta">Small, free tools for reading research with a clear head.</p>
        </div>
      </div>
      <div className="grid">
        {TOOLS.map((t) => (
          <Link key={t.href} className="card" href={t.href}>
            <div className={`spine ${t.spine}`} />
            <div className="in">
              <h3>{t.name}</h3>
              <p>{t.blurb}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
