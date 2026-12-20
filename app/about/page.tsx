// Trang "About": câu chuyện người sáng lập, Reference Check, và cách kiểm chứng bài viết (minh bạch biên tập).
// Câu chuyện người sáng lập chỉ dùng điều Lucy đã kể. Lucy xác nhận 2026-12-19: giữ tên "Lucy", câu "not sponsored" là đúng.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import Image from "next/image";
import { formatDate } from "@/lib/format";

const UPDATED = "2026-12-19T00:00:00Z";

export const metadata: Metadata = pageMeta({
  title: "About No Fear AI: built by a student, for students",
  description:
    "Why a student built No Fear AI, how Reference Check spots references an AI chatbot made up, and how every article is sourced and checked.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="band">
      <article>
        <h1>About No Fear AI</h1>
        <p className="meta">Last updated {formatDate(UPDATED)}</p>
        <p className="lead">
          No Fear AI is a small, independent project built by a student, for students and working people who want
          to use AI without being fooled by it. Its main tool checks the thing students worry about most: references
          that an AI chatbot made up.
        </p>

        <h2 id="why">Why a student built this</h2>
        <figure className="founder">
          <Image
            src="/images/lucy.webp"
            alt="Lucy, the student who built No Fear AI"
            width={600}
            height={800}
            sizes="(max-width: 560px) 160px, 200px"
            priority
          />
          <figcaption>Lucy, founder of No Fear AI</figcaption>
        </figure>
        <p>
          I&apos;m Lucy, and I&apos;m a student. I use AI for study like most people around me do, and I&apos;ve seen a
          paid chatbot give me wrong answers in maths and accounting in exactly the same confident tone as the right
          ones.
        </p>
        <p>
          The mistake that worries students most is a quieter one. You ask a chatbot for sources, it gives you a neat
          reference list with authors, years and journal names, and some of those papers don&apos;t exist. If you hand
          that in, you can lose marks over a citation you never meant to fake. Checking every reference by hand takes
          time you usually don&apos;t have the night before a deadline.
        </p>
        <p>
          Most research tools are made by big companies for researchers, and they speak the language of researchers. I
          understand the worry of losing marks over a wrong citation because I&apos;m a student too. So I&apos;m building
          the tools I&apos;d want myself, explained in plain words.
        </p>

        <section className="box guard" aria-labelledby="reference-check">
          <h2 id="reference-check">Check a reference list in one go</h2>
          <p>
            Paste the reference list a chatbot wrote for you, or the one from your own assignment.{" "}
            <Link href="/tools/reference-check">Reference Check</Link> looks up each reference in Crossref and OpenAlex,
            two large public databases of published research, and tells you which ones exist, which were retracted, and
            which can&apos;t be found and may be made up.
          </p>
          <p className="meta">
            &quot;Not found&quot; is a warning, not proof: books, reports and web pages are often missing from these
            databases, so check those by hand.
          </p>
          <div className="ctas">
            <Link className="btn" href="/tools/reference-check">
              Check my references
            </Link>
            <Link className="btn ghost" href="/tools/paper-check">
              Check one paper
            </Link>
          </div>
        </section>

        <h2 id="name">Why &quot;No Fear&quot;</h2>
        <p>
          Being afraid of AI doesn&apos;t make it go away, and it doesn&apos;t stop the next made-up reference from
          landing in your assignment. What helps is being able to check. Once you can see where a claim comes from, and
          whether that source is real, there is a lot less to be afraid of. That is what every tool and article here is
          for.
        </p>

        <h2>Who it&apos;s for</h2>
        <ul>
          <li>
            Students who want to use AI for study without breaking rules, learning the wrong thing or citing a source
            that doesn&apos;t exist.
          </li>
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
