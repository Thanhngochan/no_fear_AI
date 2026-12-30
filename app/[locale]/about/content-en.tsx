// Nội dung tiếng Anh của trang About. Sửa ở đây thì sửa cả content-vi.tsx.
import Link from "@/components/SiteLink";
import { env } from "@/lib/env";
import Image from "next/image";
import { formatDate } from "@/lib/format";

export function AboutEn({ updated }: { updated: string }) {
  return (
    <div className="band">
      <article>
        <h1>About No Fear AI</h1>
        <p className="meta">Last updated {formatDate(updated)}</p>
        <p className="lead">
          No Fear AI is a small, independent project built by a student, for students and researchers who want to
          use AI without being fooled by it. Its main tool checks something both have to get right: whether the
          references in your work can be found.
        </p>

        <h2 id="why">Why a student built this</h2>
        <figure className="founder">
          <Image
            src="/images/lucy.webp"
            alt="Lucy, the student who built No Fear AI"
            width={600}
            height={800}
            sizes="(max-width: 560px) 160px, 200px"
            loading="eager"
            fetchPriority="high"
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
          Researchers face the same problem with more at stake. The list is longer, the work is published under your
          name, and a made-up reference is not the only risk: a paper you cite can also be retracted after you first
          saved it.
        </p>
        <p>
          I know the student side of this first-hand, because I&apos;m a student too. The question underneath is the
          same for both: can this source be found, and has it been retracted? So I&apos;m building tools that answer it in
          plain words, and show you where the answer comes from.
        </p>

        <section className="box guard" aria-labelledby="reference-check">
          <h2 id="reference-check">Check a reference list in one go</h2>
          <p>
            Paste the reference list a chatbot wrote for you, or the one from your own assignment or paper.{" "}
            <Link href="/tools/reference-check">Reference Check</Link> looks up each reference in Crossref and OpenAlex,
            two large public databases of published research. It looks books up in Open Library too, a free online book
            catalogue. Then it tells you which ones were found, which were retracted, and which can&apos;t be found.
          </p>
          <p className="meta">
            &quot;Not found&quot; is a warning, not proof. Reports, web pages and some books are missing from these databases,
            so check those by hand.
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
          landing in your work. What helps is being able to check. Once you can see where a claim comes from, and
          whether that source is real, there is a lot less to be afraid of. That is what every tool and article here is
          for.
        </p>

        <h2>Who it&apos;s for</h2>
        <ul>
          <li>
            <strong>Students</strong> who want to use AI for study without breaking rules, learning the wrong thing or
            citing a source that doesn&apos;t exist.
          </li>
          <li>
            <strong>Researchers</strong>, from a first thesis to a journal paper, who want to check a reference list for
            made-up, mismatched or retracted papers before they submit.
          </li>
        </ul>
        <p>
          Everyone else is welcome too. The <Link href="/guides">guides</Link> are written in plain words, for
          anyone who uses AI and wants to check what it says.
        </p>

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
          Found a mistake, a dead link or a better source? Leave a comment under the article
          {env.forumOpen ? <>, or start a thread in the <Link href="/forum?topic=sources">forum</Link></> : null}. Confirmed mistakes are fixed and the article&apos;s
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
