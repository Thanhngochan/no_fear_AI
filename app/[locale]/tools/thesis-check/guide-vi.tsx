// Bản tiếng Việt, phần "Đang viết": cách viết luận văn bằng tiếng Anh.
// Mẫu câu và câu ví dụ do No Fear soạn. Chỗ nào dựa vào tài liệu thì có link ngay tại chỗ.
import SiteLink from "@/components/SiteLink";
import { CopyButton } from "@/components/CopyCitation";

const HULL = "https://libguides.hull.ac.uk/dissertations/tenses";
const MELBOURNE = "https://students.unimelb.edu.au/academic-skills/graduate-research-services/writing-thesis-sections-part-1";
const PHRASEBANK = "https://www.phrasebank.manchester.ac.uk/";
const UEF = "https://jst.tnu.edu.vn/jst/article/download/10966/pdf";

const SECTIONS: { id: string; name: string; asks: string; tense: string; frames: string[]; trap: string }[] = [
  {
    id: "introduction",
    name: "Introduction (Mở đầu)",
    asks: "Vì sao đề tài này đáng làm, và bài sẽ trả lời câu hỏi nào?",
    tense: "Hiện tại.",
    frames: ["Little is known about how … affects … in Vietnam.", "This thesis examines whether …", "Chapter 2 reviews … and Chapter 3 describes …"],
    trap: "Mở đầu quá xa, kiểu “Since the beginning of time”. Vào thẳng vấn đề, đi từ rộng tới câu hỏi của bạn.",
  },
  {
    id: "literature",
    name: "Literature review (Tổng quan)",
    asks: "Người khác đã biết gì, và còn thiếu chỗ nào để bài của bạn lấp vào?",
    tense: "Quá khứ cho kết quả của một nghiên cứu cụ thể, hiện tại cho điều đã được công nhận, hiện tại hoàn thành cho cả một mảng nghiên cứu.",
    frames: ["Nguyen (2021) found that …", "Several studies have examined … (Le, 2019; Tran, 2022).", "However, these studies did not consider …"],
    trap: "Kể từng bài một như danh sách. Gom các bài theo ý, rồi nói chúng giống và khác nhau ở đâu.",
  },
  {
    id: "method",
    name: "Methodology (Phương pháp)",
    asks: "Bạn đã làm gì, với ai, bằng cách nào, để người khác làm lại được?",
    tense: "Quá khứ, vì việc đã làm xong.",
    frames: ["Data were collected from … students at …", "Participants were asked to …", "This method was chosen because …"],
    trap: "Giữ nguyên thì tương lai của đề cương: “I will interview…” phải đổi thành “I interviewed…”.",
  },
  {
    id: "results",
    name: "Results (Kết quả)",
    asks: "Bạn tìm thấy gì?",
    tense: "Quá khứ. Riêng câu chỉ vào bảng thì dùng hiện tại: “Table 4.1 shows…”.",
    frames: ["Table 4.1 shows that …", "More than half of the respondents (62.5%) reported …", "No clear difference was found between … and …"],
    trap: "Đọc lại từng con số trong bảng. Chỉ nói con số quan trọng nhất và nó trả lời câu hỏi nào.",
  },
  {
    id: "discussion",
    name: "Discussion (Bàn luận)",
    asks: "Kết quả đó có nghĩa gì, và khớp hay trái với người khác?",
    tense: "Chủ yếu hiện tại, quá khứ khi nhắc lại kết quả.",
    frames: ["This suggests that …", "This finding is consistent with Le (2019), who …", "One possible explanation is that …"],
    trap: "Dùng “prove” cho một khảo sát nhỏ. Dùng “suggest”, “may”, “appear to” cho đúng mức.",
  },
  {
    id: "conclusion",
    name: "Conclusion (Kết luận)",
    asks: "Câu trả lời cho câu hỏi ban đầu là gì, còn giới hạn nào, làm tiếp gì?",
    tense: "Chủ yếu hiện tại, quá khứ khi nhắc lại việc đã làm.",
    frames: ["This thesis set out to …", "The main limitation of this study is …", "Further research could …"],
    trap: "Đưa thêm số liệu hoặc ý mới. Phần này chỉ tổng kết điều đã có trong bài.",
  },
  {
    id: "abstract",
    name: "Abstract (Tóm tắt)",
    asks: "Nếu người đọc chỉ đọc một đoạn thì họ cần biết gì?",
    tense: "Hiện tại cho bối cảnh và ý nghĩa, quá khứ cho phương pháp và kết quả.",
    frames: ["This study investigated …", "A survey of … students was conducted.", "The results indicate that …"],
    trap: "Viết chung chung mà không có kết quả. Nên có ít nhất một con số hoặc một phát hiện cụ thể.",
  },
];

const ERRORS: [string, string, string][] = [
  ["Thiếu a, an, the", "Survey was sent to students of university.", "A survey was sent to students at the university."],
  ["Ghép hai câu bằng dấu phẩy", "The sample was small, the results are still useful.", "The sample was small, but the results are still useful."],
  ["Quên số nhiều", "Three factor affect this decision.", "Three factors affect this decision."],
  ["Động từ không hợp chủ ngữ", "The result show a clear trend.", "The result shows a clear trend."],
  ["Lẫn thì", "We interviewed 20 students and ask about sleep.", "We interviewed 20 students and asked about sleep."],
  ["Sai giới từ", "This depends of the school.", "This depends on the school."],
  ["Dùng cả cặp “tuy… nhưng”", "Although the sample is small, but it is useful.", "Although the sample is small, it is useful."],
];

export function GuideVi() {
  return (
    <div className="gd">
      <h2>Viết luận văn bằng tiếng Anh</h2>
      <p>
        Dành cho bạn học ngành Ngôn ngữ Anh, chương trình chất lượng cao, hoặc phải nộp bài bằng tiếng Anh. Làm theo thứ tự dưới đây,
        mở từng phần khi viết tới. Quy định của khoa và lời giảng viên hướng dẫn luôn đứng trước trang này.
      </p>

      <h3 id="viet-thu-tu">1. Viết theo thứ tự nào?</h3>
      <p>Không cần viết từ trang đầu. Thứ tự mình gợi ý:</p>
      <ol className="gd-order">
        <li><strong>Câu hỏi nghiên cứu.</strong> Viết thành một câu. Phần nào sau này cũng phải trả lời nó.</li>
        <li><strong>Tổng quan, bản nháp.</strong> Chưa cần đẹp, vì bạn sẽ sửa lại khi có kết quả.</li>
        <li><strong>Phương pháp, rồi Kết quả.</strong> Dễ viết nhất vì bạn chỉ kể điều đã làm và đã thấy.</li>
        <li><strong>Bàn luận.</strong> Giải thích kết quả, so với các bài trong tổng quan.</li>
        <li><strong>Mở đầu và Kết luận, viết cùng lúc.</strong> Mở đầu hỏi gì thì Kết luận trả lời đúng cái đó.</li>
        <li><strong>Tóm tắt.</strong> Viết sau cùng.</li>
      </ol>
      <p className="meta">
        <span>
          Viết Mở đầu cùng Kết luận và sửa lại Tổng quan sau khi có kết quả là lời khuyên của{" "}
          <a href={MELBOURNE} target="_blank" rel="noopener noreferrer">Đại học Melbourne</a>.
        </span>
      </p>

      <h3 id="viet-tung-phan">2. Mỗi phần viết gì?</h3>
      <p>Bấm vào phần bạn đang viết để xem câu hỏi cần trả lời, thì của động từ, mẫu câu và lỗi dễ gặp.</p>
      <div className="rc-results">
        {SECTIONS.map((s) => (
          <details key={s.id} id={`viet-${s.id}`} className="rc-found">
            <summary>{s.name}</summary>
            <p><strong>Trả lời câu hỏi:</strong> {s.asks}</p>
            <p><strong>Thì:</strong> {s.tense}</p>
            <p><strong>Mẫu câu:</strong></p>
            <ul lang="en">
              {s.frames.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <CopyButton label="Chép mẫu câu" text={s.frames.join("\n")} />
            <p><strong>Dễ sai:</strong> {s.trap}</p>
          </details>
        ))}
      </div>
      <p className="meta">
        <span>
          Cách dùng thì theo <a href={HULL} target="_blank" rel="noopener noreferrer">thư viện Đại học Hull</a>. Cần thêm mẫu câu thì xem{" "}
          <a href={PHRASEBANK} target="_blank" rel="noopener noreferrer">Academic Phrasebank của Đại học Manchester</a>, chia sẵn theo từng phần.
        </span>
      </p>

      <h3 id="viet-loi">3. Lỗi tiếng Anh nên tự soát</h3>
      <p>
        Sáu lỗi đầu xếp theo mức hay gặp trong{" "}
        <a href={UEF} target="_blank" rel="noopener noreferrer">một nghiên cứu năm 2024</a> với 57 sinh viên năm nhất ở TP.HCM, nên chưa
        chắc đúng với mọi người. Lỗi cuối do tiếng Việt dùng cả cặp từ nối.
      </p>
      <ol className="gd-errors">
        {ERRORS.map(([name, wrong, right]) => (
          <li key={name}>
            <strong>{name}</strong>
            <span lang="en"><span aria-hidden="true" className="no">✕</span><span className="sr-only">Sai: </span> {wrong}</span>
            <span lang="en"><span aria-hidden="true" className="yes">✓</span><span className="sr-only">Đúng: </span> {right}</span>
          </li>
        ))}
      </ol>

      <h3 id="viet-ai">4. Dùng AI sao cho an toàn?</h3>
      <ul>
        <li>Hỏi khoa trước xem được dùng AI tới đâu, và có phải ghi lại hay không.</li>
        <li>Tự viết ý của mình trước, kể cả bằng tiếng Việt. Sau đó mới nhờ AI chỉ ra lỗi ngữ pháp và giải thích vì sao sai.</li>
        <li>
          AI có thể đưa nguồn không tồn tại. Nguồn nào AI gợi ý thì <SiteLink href="/tools/reference-check">kiểm tra xem có tìm thấy không</SiteLink> rồi
          mới mở ra đọc.
        </li>
        <li>Đừng dán tên, số điện thoại hay câu trả lời riêng của người tham gia khảo sát vào chatbot.</li>
      </ul>

      <section className="box gd-next">
        <h3>Viết xong một chương?</h3>
        <p>
          Soát luôn, đừng đợi tới cuối. Trang đọc được cả bài tiếng Anh: nhầm a với an, hai từ nối trong một câu, lẫn chính tả Anh và Mỹ,
          trích dẫn thiếu, bảng đánh số sai.
        </p>
        <a className="btn" href="#soat">Soát file Word của mình</a>
      </section>
    </div>
  );
}
