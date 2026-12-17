// Trang "Start here": hướng dẫn ngắn cho người mới dùng AI. Mọi ý quan trọng đều có nguồn ở cuối trang.
// Sửa nội dung: sửa trực tiếp file này, rồi đổi UPDATED thành ngày sửa.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import type { Source } from "@/lib/types";
import { SourceList } from "@/components/SourceList";

const UPDATED = "2026-12-16T00:00:00Z";

const SOURCES: Source[] = [
  {
    title: "NIST AI 600-1: Artificial Intelligence Risk Management Framework, Generative AI Profile (2024)",
    url: "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence",
  },
  {
    title: "APA Style blog: How to cite ChatGPT (McAdoo, 2023, updated 2025)",
    url: "https://apastyle.apa.org/blog/how-to-cite-chatgpt",
  },
  {
    title: "Google: Gemini Apps Privacy Hub",
    url: "https://support.google.com/gemini/answer/13594961?hl=en",
  },
  {
    title: "US Federal Trade Commission: Scammers use AI to enhance their family emergency schemes (2023)",
    url: "https://consumer.ftc.gov/consumer-alerts/2023/03/scammers-use-ai-enhance-their-family-emergency-schemes",
  },
];

export const metadata: Metadata = pageMeta({
  title: "Getting started with AI",
  description: "What AI chatbots actually do, why they can be confidently wrong, and five habits for using them safely at school and at work.",
  path: "/start",
});

export default function StartPage() {
  return (
    <div className="band">
      <article>
        <p className="meta">Start here · 5 min read</p>
        <h1>Getting started with AI, without the fear</h1>
        <p className="lead">
          You don&apos;t need to code or understand the maths to use AI well. You need to know what it is good at, where it
          goes wrong, and a few habits that keep you safe. That&apos;s all this page covers.
        </p>

        <h2>What a chatbot actually does</h2>
        <p>
          Tools like ChatGPT, Gemini and Claude are built on large language models. They write an answer by predicting
          what text is likely to come next, based on patterns learned from huge amounts of writing. That makes them fast
          and fluent. It does not make them right.
        </p>
        <p>
          The US National Institute of Standards and Technology (NIST) lists &quot;confabulation&quot; as a key risk of
          generative AI: the production of confidently stated but erroneous or false content, often called
          &quot;hallucinations&quot; <a href="#sources-h">[1]</a>. A wrong answer can sound exactly as sure as a right one.
        </p>

        <h2>Five habits that keep you safe</h2>
        <ol className="steps">
          <li>
            <strong>Check every fact that matters against the original.</strong> When the APA Style team asked ChatGPT for
            references, one of the five it supplied appeared not to be a real article <a href="#sources-h">[2]</a>. Ask
            the tool where a claim comes from, then open that source and read it yourself.
          </li>
          <li>
            <strong>Don&apos;t paste what you wouldn&apos;t show a stranger.</strong> Google&apos;s Gemini privacy page says
            some chats are read by human reviewers and asks people not to enter confidential information{" "}
            <a href="#sources-h">[3]</a>. At work, check your company&apos;s AI policy before pasting client or internal
            data.
          </li>
          <li>
            <strong>Follow the rules where you are, and say when you used AI.</strong> Schools, journals and employers set
            different rules. If you need to cite AI help, APA suggests describing how you used the tool and including the
            prompt <a href="#sources-h">[2]</a>.
          </li>
          <li>
            <strong>Slow down when a message is urgent.</strong> AI can copy a voice. The FTC warns that a panicked call
            that sounds like a family member asking for money may be a voice clone, and advises calling the person back on
            a number you know is theirs <a href="#sources-h">[4]</a>.
          </li>
          <li>
            <strong>Use AI to start, not to finish.</strong> Let it explain, outline or draft. The checking, the judgement
            and the final say stay with you.
          </li>
        </ol>

        <h2>When AI hands you a source</h2>
        <ul>
          <li>Open the link. If it doesn&apos;t exist or doesn&apos;t say what the AI claimed, don&apos;t use it.</li>
          <li>Check the date. Advice about AI tools goes out of date in months, not years.</li>
          <li>
            For a scientific paper, paste its DOI or title into <Link href="/tools/paper-check">Paper Check</Link> to see
            whether it was retracted, peer reviewed or published in a journal worth trusting.
          </li>
        </ul>

        <h2>Where to go next</h2>
        <p>
          Browse <Link href="/topics">topics</Link> for practical guides on AI for study and AI at work, or ask a question
          in the <Link href="/forum">forum</Link>. No question is too basic.
        </p>

        <SourceList sources={SOURCES} updatedAt={UPDATED} />
      </article>
    </div>
  );
}
