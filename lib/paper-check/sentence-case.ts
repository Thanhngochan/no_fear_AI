// Đổi tên bài sang "sentence case" cho APA: chỉ viết hoa chữ đầu, chữ đầu sau dấu hai chấm, và tên riêng.
// https://apastyle.apa.org/style-grammar-guidelines/capitalization/sentence-case
// Máy không biết hết tên riêng, nên:
// - Tên bài vốn đã viết thường thì giữ nguyên mọi chữ hoa (đó là tên riêng do nhà xuất bản ghi).
// - Chữ có hoa ở giữa hoặc có số ("DNA", "ChatGPT", "COVID-19") luôn giữ nguyên.
// - Vài tên riêng hay gặp (nước, dân tộc, ngày tháng, nhà khoa học) nằm trong danh sách dưới đây.
// Phần còn lại người dùng tự xem lại: `changed` cho biết để hiện lời nhắc.
import { looksTitleCase } from "./cite-source";

const NAMES = new Set(
  `Africa African Africans America American Americans Asia Asian Asians Europe European Europeans Oceania Pacific Atlantic Arctic Antarctic Antarctica Mediterranean
  Australia Australian Australians Austria Austrian Bangladesh Belgium Belgian Brazil Brazilian Britain British Cambodia Canada Canadian Canadians Chile Chilean China Chinese Colombia Cuba Denmark Danish Egypt Egyptian England English Ethiopia Finland Finnish France French Germany German Germans Ghana Greece Greek India Indian Indians Indonesia Indonesian Iran Iranian Iraq Iraqi Ireland Irish Israel Israeli Italy Italian Japan Japanese Kenya Korea Korean Koreans Laos Lebanon Malaysia Malaysian Mexico Mexican Myanmar Nepal Netherlands Dutch Nigeria Nigerian Norway Norwegian Pakistan Pakistani Palestine Palestinian Peru Philippines Filipino Poland Portugal Portuguese Russia Russian Scotland Scottish Singapore Singaporean Spain Spanish Sweden Swedish Switzerland Swiss Syria Syrian Taiwan Taiwanese Thailand Thai Turkey Turkish Ukraine Ukrainian Vietnam Vietnamese Wales Welsh Zealand
  Aboriginal Indigenous Māori Maori Latino Latina Latinx Hispanic Arab Arabic Latin Roman Islam Islamic Muslim Muslims Christian Christians Christianity Jewish Judaism Buddhist Buddhism Hindu Hinduism Catholic Bible Quran
  Sydney Melbourne Brisbane Perth Adelaide Canberra Queensland Tasmania Victoria London Paris Berlin Tokyo Beijing Shanghai Hanoi Wuhan Chicago Boston California Texas Florida
  Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February April June July September October November December
  Alzheimer Parkinson Huntington Hodgkin Crohn Asperger Freud Freudian Marx Marxist Marxism Kant Kantian Darwin Darwinian Newton Newtonian Einstein Bayes Bayesian Markov Gaussian Poisson Fourier Euler Bernoulli Boolean Turing Keynesian Vygotsky Piaget Bloom Likert Foucault Bourdieu Shakespeare Shakespearean Victorian
  Google Facebook Twitter Instagram Wikipedia Microsoft Amazon Netflix Uber Airbnb Python Claude Gemini Copilot`.split(/\s+/),
);

// Tên riêng nhiều từ: từng từ đứng riêng thì là từ thường ("new", "states")
const PHRASES =
  /\b(?:United (?:States|Kingdom|Nations|Arab Emirates)|New (?:Zealand|York|South Wales|Delhi|Guinea)|(?:North|South|Latin|Central) (?:America|Africa|Asia|Korea|Australia)n?|Hong Kong|Saudi Arabian?|Sri Lankan?|Viet Nam|Ho Chi Minh(?: City)?|Middle East(?:ern)?|Torres Strait(?: Islanders?)?|European Union|World Health Organization|World Bank|(?:First|Second) World War|World War|Cold War|Great (?:Britain|Depression|Barrier Reef)|Western Australian?|Los Angeles|San Francisco|Silicon Valley|Monte Carlo)\b/g;

// Từ này mở đầu tên bài hoặc phụ đề? APA viết hoa sau dấu hai chấm, gạch ngang dài và dấu kết câu
const STARTS = /(?:^|[:?!]\s+|—\s*|\s[–-]\s+)["'“”‘’([¿¡]*$/;
const PLAIN = /^\p{Lu}\p{Ll}+(?:['’]\p{Ll}+)?$/u; // "Learning", "Children's", không phải "DNA" hay "McDonald"

const capital = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

export function sentenceCase(title: string): { text: string; changed: boolean } {
  // Cả tên viết hoa ("DEEP LEARNING IN SCHOOLS"): không còn phân biệt được chữ viết tắt
  const shouting = !/\p{Ll}/u.test(title) && (title.match(/\p{Lu}{4,}/gu)?.length ?? 0) >= 2;
  const source = shouting ? title.toLowerCase().replace(/\p{L}+/gu, (w) => capital(w)) : title;
  const lower = shouting || looksTitleCase(title);

  const kept: [number, number][] = [...source.matchAll(PHRASES)].map((m) => [m.index, m.index + m[0].length]);
  let changed = false;
  const text = source.replace(/[\p{L}\p{N}]+(?:['’]\p{L}+)*/gu, (word, at: number) => {
    const before = source.slice(0, at);
    if (STARTS.test(before)) {
      // "eLife", "p53" hay "α" ở đầu câu thì giữ nguyên
      return /^(?:a|[a-zà-öø-ÿ]{2,})$/.test(word) ? capital(word) : word;
    }
    if (!lower || kept.some(([from, to]) => at >= from && at < to)) return word;
    if (word !== "A" && !PLAIN.test(word)) return word;
    if (NAMES.has(word.replace(/['’]s$/, ""))) return word;
    changed = true;
    return word.toLowerCase();
  });
  return { text, changed: changed || shouting };
}
