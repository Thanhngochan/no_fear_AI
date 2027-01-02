// Bản tiếng Anh, phần "Writing": cách viết một bài luận, mỗi bước chỉ tới đúng công cụ, và cách dùng trang soát cho hiệu quả.
// Các bước theo hướng dẫn của UNSW (link ở dưới); câu ví dụ do No Fear soạn.
import SiteLink from "@/components/SiteLink";

const UNSW = "https://www.unsw.edu.au/student/managing-your-studies/academic-skills-support/toolkit/writing/essay";
const PHRASEBANK = "https://www.phrasebank.manchester.ac.uk/";

export function GuideEn() {
  return (
    <div className="gd">
      <h2>Write an essay in six steps</h2>
      <p>Open the step you are on. Each one ends with something you should have on the page before you move on.</p>

      <div className="rc-results">
        <details className="rc-found" id="write-question" open>
          <summary>1. Understand the question</summary>
          <ul>
            <li>Underline the instruction word. <em>Discuss</em> wants more than one side. <em>Evaluate</em> wants a judgement.</li>
            <li>Underline the topic and the limits: which place, which years, which group.</li>
            <li>Rewrite the question in your own words.</li>
          </ul>
          <p><strong>You should have:</strong> one sentence that says what you must answer.</p>
        </details>
        <details className="rc-found" id="write-thesis">
          <summary>2. Decide your answer</summary>
          <p>Your answer is your thesis statement. It should be something a reasonable person could disagree with.</p>
          <p><span className="no" aria-hidden="true">✕</span> <span className="sr-only">Weak: </span>This essay is about sleep and students.</p>
          <p><span className="yes" aria-hidden="true">✓</span> <span className="sr-only">Strong: </span>Universities should start classes later, because lost sleep hurts grades more than lost study time.</p>
          <p><strong>You should have:</strong> one sentence. It can change as you read.</p>
        </details>
        <details className="rc-found" id="write-sources">
          <summary>3. Find sources you can trust</summary>
          <ul>
            <li>Start from your reading list and library search. Look for sources that disagree with you too.</li>
            <li>Write down the author, year, title and page as you read, not at the end.</li>
            <li>If a chatbot suggested a source, <SiteLink href="/tools/reference-check">check that it can be found</SiteLink>, then open it and read it.</li>
            <li>Not sure about a paper? <SiteLink href="/tools/paper-check">Paper Check</SiteLink> shows whether it was retracted and where it was published.</li>
          </ul>
          <p><strong>You should have:</strong> a list of sources, each with the one point you will use it for.</p>
        </details>
        <details className="rc-found" id="write-plan">
          <summary>4. Plan your paragraphs</summary>
          <p>For 1,000 to 1,500 words, UNSW suggests three or four main points. Write one line for each, in this order:</p>
          <ol>
            <li><strong>Point:</strong> what this paragraph says.</li>
            <li><strong>Evidence:</strong> the source or number that shows it.</li>
            <li><strong>So what:</strong> how it helps answer the question.</li>
          </ol>
          <p><strong>You should have:</strong> a plan where every line supports your answer from step 2.</p>
        </details>
        <details className="rc-found" id="write-draft">
          <summary>5. Write a rough draft</summary>
          <ul>
            <li>Start with the paragraph you know best. The introduction can wait.</li>
            <li>Introduction: move from the topic to your answer, then say what is coming.</li>
            <li>Conclusion: give your answer again and sum up why. No new evidence here.</li>
            <li>Cite as you go: (Smith, 2020). Putting citations in later is how they go missing.</li>
          </ul>
          <p>
            Stuck on a sentence? The <a href={PHRASEBANK} target="_blank" rel="noopener noreferrer">Academic Phrasebank</a> lists common
            academic phrases by purpose.
          </p>
          <p><strong>You should have:</strong> a complete draft, even if it is messy.</p>
        </details>
        <details className="rc-found" id="write-edit">
          <summary>6. Edit in two rounds</summary>
          <ol>
            <li><strong>Ideas first.</strong> Read only the first sentence of each paragraph. Do they make your argument on their own?</li>
            <li><strong>Then details.</strong> Read it aloud for grammar, then <a href="#check">check the Word file</a> for formatting and citations.</li>
          </ol>
          <p>Leave time between rounds, and ask a friend to read it once.</p>
          <p><strong>You should have:</strong> an essay you can explain without looking at it.</p>
        </details>
      </div>
      <p className="meta">
        <span>
          The order follows <a href={UNSW} target="_blank" rel="noopener noreferrer">UNSW&apos;s essay guide</a>. Your teacher&apos;s
          instructions come first.
        </span>
      </p>

      <section className="box gd-next">
        <h3 id="write-tool">Get the most out of the checker</h3>
        <ol>
          <li><strong>Use it twice.</strong> Once when the draft is complete, and once on the exact file you will submit.</li>
          <li><strong>Add your formatting rules.</strong> Pick APA 7, or type the numbers from your assignment sheet. Without them it only checks that you are consistent.</li>
          <li><strong>Fix ✕ first, then !.</strong> Use Ctrl+F in Word to find the words it quotes.</li>
          <li><strong>Judge each ! yourself.</strong> It is a reminder to look, and sometimes your version is right.</li>
          <li><strong>Then look up your sources.</strong> The checker compares citations with your list. Reference Check tells you whether each source can be found.</li>
        </ol>
        <p>It cannot tell you if your argument is good, and it does not check spelling word by word.</p>
        <a className="btn" href="#check">Check my Word file</a>
      </section>
    </div>
  );
}
