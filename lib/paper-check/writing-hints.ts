// "Bài này giúp bạn viết về gì": tìm trong tóm tắt vài câu có thể dùng, theo cụm từ cố định. Không dùng AI.
// Hàm thuần, chạy trong trình duyệt trên tóm tắt đã tải về: không gọi mạng, không gửi gì đi.
// Thà thiếu còn hơn sai: câu phủ định, câu nêu mục tiêu hay cách làm đều bị bỏ qua, và không đoán khi không khớp.
import { splitSentences } from "./sentences";

export type HintKind = "data" | "cause" | "linked" | "result" | "benefit" | "risk" | "limitation";
export type Hint = { kind: HintKind; sentence: string };

export const MAX_HINTS = 4;
// Nhãn tạm ẩn (Lucy, 2026-12-28): "Lợi ích" sai 2 trong 4 câu ở vòng thử cuối. Đo lại trên tóm tắt mới, đạt rồi thì bỏ ra khỏi đây
export const PAUSED: ReadonlySet<HintKind> = new Set<HintKind>(["benefit"]);
// Dài hơn mức này thường là nhiều câu dính nhau
const MAX_SENTENCE = 600;

// Câu phủ định hoặc chưa rõ: gắn nhãn là ngược nghĩa
const NEGATED =
  /\b(?:not|no|nor|neither|never|none|without|cannot|hardly|(?<!\ba )few|little|unclear|unknown|uncertain|inconclusive|insufficient|equivocal|contradictory|conflicting|controversial|(?:non-?|in)significant(?:ly)?|absence of|lack(?:s|ed|ing)?|fail(?:s|ed|ure)? to)\b|n['’]t\b/i;

// Câu hỏi, giả định, mục tiêu, cách làm: có cụm từ nhưng chưa phải là điều bài kết luận
const NOT_A_CLAIM = new RegExp(
  [
    String.raw`\?`,
    // Tên mục của tóm tắt có cấu trúc
    String.raw`^[\W]*(?:main outcomes?|outcome measures?|methods?|materials|design|setting|objectives?|aims?|purpose|data sources)\b[^:]{0,60}:`,
    String.raw`\b(?:whether|if|would|could|should|might|future|aim(?:s|ed|ing)?|seek(?:s|ing)? to|sought to|objectives?|purpose|goal|hypothes\w+|gaps?|recommend\w*|guidelines?|advisable|in this (?:review|paper|article)|overview|summari[sz](?:e|es|ed|ing)|(?:some|critics) (?:argue|claim|believe)|hoped?|end-?points?|outcomes? included|target population|further (?:research|stud\w+|examination|investigation))\b`,
    // "This study investigates…", "We examined…", "the authors assessed…"
    String.raw`\b(?:stud(?:y|ies)|paper|article|report|review|research|work|we|authors?)\s+(?:\w+ly |also |then |have |has )?(?:investigat|examin|explor|analy[sz]|assess|evaluat|review|compar|discuss|describ|identif|address|seek|sought|present|focus|consider|test|search|propos|highlight|summari|outlin|provid|report on|develop|us(?:e|ed|es)\b|conduct|perform|measur|collect)\w*`,
    // "Risks were assessed using…"
    String.raw`\b(?:was|were|is|are|been)\s+(?:\w+ly )?(?:studied|investigated|examined|explored|analy[sz]ed|assessed|evaluated|reviewed|compared|discussed|described|measured|collected|calculated|performed|conducted|used|excluded|searched|extracted|included|considered|presented|highlighted|summari[sz]ed)\b`,
    String.raw`\bto (?:investigate|examine|explore|analy[sz]e|assess|evaluate|determine|identify|compare|test|estimate|understand)\b`,
  ].join("|"),
  "i",
);

// "95% CI" là mức tin cậy, không phải số liệu của bài
const CONFIDENCE = /\b9\d(?:\.\d)?\s?% (?:[\p{L}-]+ )?(?:confidence|credible|CrI|CI)\b|\b9\d\s?%\s?CI\b/giu;

type Rule = { kind: HintKind; phrase: RegExp; skip?: RegExp; anySentence?: boolean };

const RULES: Rule[] = [
  {
    kind: "data",
    // "participants" và "sample of" phải đi cùng một con số
    phrase:
      /\d\s?%|\bn\s?=\s?\d|\bsample of (?:[\p{L}-]+ ){0,2}\d|\d (?:[\p{L}-]+ ){0,3}participants\b|\bparticipants (?:were|included|comprised|\()\s?(?:[\p{L}-]+ ){0,2}\d/iu,
    skip: /\bsignificance\b|\bconfidence level\b/i,
    anySentence: true, // số người tham gia thường nằm trong câu tả cách làm
  },
  { kind: "cause", phrase: /\b(?:caused by|led to|due to)\b/i, skip: /\b(?:other|various|different|many|several) (?:factors|reasons|causes|circumstances)\b/i },
  // Phải là lời khẳng định: "was associated with". Bỏ "tweets associated with", "costs associated with"
  { kind: "linked", phrase: /\b(?:is|are|was|were|be|been|\p{L}+ly)\s+(?:\p{L}+ly |also )*(?:associated|correlated) with\b/iu },
  { kind: "result", phrase: /\b(?:we found|results show(?:ed|s)?)\b/i },
  {
    kind: "benefit",
    // "improved" phải là động từ ("attendance improved") hoặc là kết quả ("led to improved…"),
    // "benefits" phải đi với "has, offers, showed…" hoặc "benefits of … are". Chỉ nhắc tới lợi ích thì chưa tính
    phrase: new RegExp(
      [
        String.raw`(?<!\b(?:through|to|of|with|for|an?|the|and|or|in|by|via|from|towards?|more|into|as|on|that|their|its|including|because|enabl(?:e|es|ing)|be)\s)\bimproved\b`,
        String.raw`\b(?:led to|leads to|result(?:s|ed) in)\s+(?:[\p{L}-]+ )?improved\b`,
        String.raw`\b(?:ha[sd]|have|shows?|showed|shown|offers?|offered|provid\w+|confer\w*|yield\w*|bring\w*|gain\w*|generat\w+|produc\w+|deliver\w*|experienced|report(?:s|ed)|noting)\s+(?:[\p{L}-]+ ){0,4}benefits?\b`,
        String.raw`\bbenefits?\b(?: [\p{L}-]+){0,7} (?:is|are|was|were|ha[sv]e? been|includ\w+|appear|persist\w*|outweigh\w*)\b`,
        String.raw`\bbenefit(?:t)?ed (?:from|\p{L}+ly)\b`,
      ].join("|"),
      "iu",
    ),
    skip: /\b(?:may|need|must|awareness|combine|diminish\w*|erod\w*|threat\w*|cost[-–]benefit|risk[-–]benefit|(?:reduc|lower|decreas|less|limit|offset|small)\w* (?:\p{L}+ ){0,3}(?:benefits?|improved))\b/iu,
  },
  {
    kind: "risk",
    phrase:
      /\b(?:increas\w*|higher|greater|elevated|rais(?:e|es|ed|ing)|pos(?:e|es|ed|ing)|carr(?:y|ies|ied))\b[^.;]{0,50}(?<![-‐‑])\brisks?\b(?![-‐‑])|(?<![-‐‑])\brisks? of (?:[\p{L}-]+ ){1,5}(?:is|are|was|were)\b|\brisk factors? for\b|\badverse\b|\bharm(?:s|ful)?\b/iu,
    // Giảm rủi ro là lợi ích, không phải rủi ro
    skip: /\b(?:reduc|lower|decreas|declin|prevent|protect|mitigat|minimi|avoid|safe\b|less\b|fewer\b)\w*|\bat[- ](?:\p{L}+ )?risk\b|\brisk of bias\b|\bharm reduction\b|\brisk is (?:weak|small|low)\b|\btak(?:e|es|ing) (?:the |a )?risks?\b/iu,
  },
  {
    kind: "limitation",
    phrase: /\blimitations? (?:of|is|are|was|were|include[sd]?)\b|\blimited by\b/i,
    skip: /\b(?:despite|overcom\w*|address\w*|discussed)\b/i,
  },
];

/** Tối đa 4 nhãn, mỗi nhãn một câu gốc nguyên văn; mỗi câu chỉ dùng cho một nhãn. */
export function writingHints(paragraphs: string[], paused = PAUSED): Hint[] {
  const sentences = paragraphs
    .flatMap(splitSentences)
    // Câu bị cắt giữa chừng ("…") hoặc có công thức đã thay bằng "[formula]" thì không còn nguyên văn
    .filter((s) => s.length <= MAX_SENTENCE && /[.!]["”’')\]]*$/.test(s) && !s.includes("[formula]") && !NEGATED.test(s));
  const out: Hint[] = [];
  for (const { kind, phrase, skip, anySentence } of RULES) {
    if (out.length === MAX_HINTS) break;
    if (paused.has(kind)) continue;
    const sentence = sentences.find(
      (s) => phrase.test(kind === "data" ? s.replace(CONFIDENCE, "") : s) && !skip?.test(s) && (anySentence || !NOT_A_CLAIM.test(s)) && !out.some((h) => h.sentence === s),
    );
    if (sentence) out.push({ kind, sentence });
  }
  return out;
}
