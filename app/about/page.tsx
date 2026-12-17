// Trang "About": mục tiêu của trang và cách kiểm chứng bài viết (minh bạch biên tập).
// TODO: bản nháp, chỉnh cho đúng cách làm thực tế rồi đổi UPDATED thành ngày sửa.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { formatDate } from "@/lib/format";

const UPDATED = "2026-12-16T00:00:00Z";

export const metadata: Metadata = pageMeta({
  title: "About and how articles are checked",
  description: "Why No Fear AI exists, how every article is sourced and dated, and how to report a mistake.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="band">
      <article>
        <h1>About No Fear AI</h1>
        <p className="meta">Last updated {formatDate(UPDATED)}</p>
        <p className="lead">
          A lot of what people read about AI comes with no source, no date and a lot of hype or fear. No Fear AI is a
          small, independent project for students and working people who want straight answers they can check.
        </p>

        <h2>Who it&apos;s for</h2>
        <ul>
          <li>Students who want to use AI for study without breaking rules or learning the wrong thing.</li>
          <li>Office workers who keep hearing they should &quot;use AI&quot; and want to know how, safely.</li>
          <li>Anyone who has read a confident claim about AI and wondered where it came from.</li>
        </ul>

        <h2 id="how-we-verify">How articles are checked</h2>
        <ol className="steps">
          <li>
            <strong>Original sources first.</strong> Claims point to the study, the official documentation or the policy
            itself, not to a news story or a social media post about it.
          </li>
          <li>
            <strong>Every article lists its sources.</strong> They appear at the end of the article so you can read them
            yourself. An article cannot be published without at least one.
          </li>
          <li>
            <strong>Every article shows a date.</strong> You can see when it was published and when it was last updated.
          </li>
          <li>
            <strong>Uncertainty is stated, not hidden.</strong> If the evidence is thin, mixed or early, the article says
            so.
          </li>
          <li>
            <strong>Research is checked before it is cited.</strong> Papers are run through{" "}
            <Link href="/tools/paper-check">Paper Check</Link> for retractions and peer-review status.
          </li>
        </ol>

        <h2>How AI is used here</h2>
        <p>
          AI tools may help with outlines, wording or translation. Facts are checked by a person against the listed
          sources before an article is published, and the author is responsible for every word.
        </p>

        <h2 id="corrections">Corrections</h2>
        <p>
          Found a mistake, a dead link or a better source? Leave a comment under the article, or start a thread in the{" "}
          <Link href="/forum?topic=sources">forum</Link>. Confirmed mistakes are fixed and the article&apos;s
          &quot;last updated&quot; date changes with the fix.
        </p>

        <h2>What this site is not</h2>
        <p>
          It is not legal, medical or financial advice, and it is not sponsored by any AI company. When a tool is
          mentioned, it is because it is useful to explain, not because anyone paid for it.
        </p>
      </article>
    </div>
  );
}
