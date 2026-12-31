// Tên người Việt và nguồn tiếng Việt. Hàm thuần, không gọi mạng, không dùng AI.
//
// Tạp chí Việt Nam gửi tên lên Crossref theo nhiều kiểu (đều có thật):
//   given "Trần Hoàng", family "Long"        đảo: "họ" lại là tên
//   given "TẠ", family "DUY CÔNG CHIẾN"      đảo, họ đứng một mình
//   given "Hà", family "Nguyễn Thị Thu"      tên bị tách ra khỏi họ và tên đệm
//   family "Lương Thanh Cường"               gộp cả tên vào một ô
//   given "Như Quỳnh", family "Nguyễn"       đúng
// Cách làm: tên Việt viết xuôi luôn bắt đầu bằng họ, nên thử từng thứ tự và xem từ đầu tiên có phải là họ không.
// Hai thứ tự ngang nhau thì không đoán: giữ nguyên tên và để người dùng tự kiểm tra (sure: false).

// Dấu chỉ tiếng Việt mới có. Không tính "é", "ã", "ă", "đ", vì tiếng Pháp, Bồ Đào Nha, Romania, Croatia cũng dùng.
const VIETNAMESE_LETTER = /[ơưƠƯ\u1EA0-\u1EF9]/;

export function isVietnameseText(s: string | undefined): boolean {
  return VIETNAMESE_LETTER.test((s ?? "").normalize("NFC"));
}

// Có nơi để sót dấu chú thích sau tên: "PHƯƠNG*"
const words = (s: string | undefined) => (s ?? "").normalize("NFC").replace(/[*†‡\d]+/g, " ").split(/\s+/).filter(Boolean);
// Chữ thường, bỏ dấu, chỉ giữ chữ cái
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d").replace(/[^\p{L}]/gu, "");

// Họ hầu như không dùng làm tên
const SURNAMES =
  "nguyễn trần lê phạm huỳnh phan võ đặng bùi đỗ hồ ngô đinh trịnh trương đàm tạ phùng tô tống nghiêm quách chu khổng hứa mạc lã lại cái phó khuất nông ông mã đậu cù ngụy nguỵ bế lò sầm lường thiều nhữ khưu lục trầm".split(" ");
// Vừa là họ vừa là tên hay tên đệm: "Vũ Minh Hà" và "Nguyễn Hoàng Vũ"
const ALSO_GIVEN_NAMES =
  "hoàng vũ dương lý mai hà lâm châu thái vương kiều lương đào đoàn cao lưu tăng triệu doãn la thạch bạch từ ninh giang tôn âu diệp hàn cung đồng phí đường khương tiêu lữ danh".split(" ");

const RANK = new Map([...ALSO_GIVEN_NAMES.map((w) => [w, 1] as const), ...SURNAMES.map((w) => [w, 2] as const)]);
const PLAIN_RANK = new Map([...RANK].sort((a, b) => a[1] - b[1]).map(([w, rank]) => [fold(w), rank]));

// Từ đầu của tên viết xuôi có phải là họ không? 0 = không, 1 = có thể, 2 = gần như chắc, 3 = chắc.
// "Thị" và "Văn" hay đứng ngay sau họ, nên cũng nhận ra được họ hiếm: "Lành Thị Ngọc", "Dụng Văn Lữ".
// So có dấu, vì "Lệ" hay "Trân" là tên chứ không phải họ Lê, Trần. Tên viết không dấu thì mới so không dấu.
function rank(name: string[], guessRare = true): number {
  const plain = name.every((w) => fold(w) === w.toLowerCase().replace(/[.-]/g, ""));
  const first = name[0]?.toLowerCase() ?? "";
  const r = (plain ? PLAIN_RANK : RANK).get(first) ?? 0;
  if (!r && !guessRare) return 0;
  const next = name.length > 2 ? name[1].toLowerCase() : "";
  if (/^th[iị]$/.test(next)) return r ? 3 : 2;
  return Math.max(r, /^v[aă]n$/.test(next) ? 1 : 0);
}

// Một âm tiết tiếng Việt, đã bỏ dấu. "Smith", "John", "Garcia" không phải
const SYLLABLE = /^(?:ngh?|ch|gh|gi|kh|nh|ph|qu|th|tr|[bcdghklmnpqrstvx])?(?:[ieyuoa]{1,3})(?:ch|ng|nh|[cmnpt])?$/;
const INITIALS = /^(?:\p{Lu}\.?){1,4}$/u;

const syllables = (name: string[]) => name.flatMap((w) => w.split("-")).filter(Boolean);
const isInitials = (w: string) => INITIALS.test(w) && !SYLLABLE.test(fold(w));

function isVietnameseName(name: string[], title: string): boolean {
  const full = syllables(name).filter((w) => !isInitials(w));
  if (!full.length || name.length > 7 || !full.every((w) => SYLLABLE.test(fold(w)))) return false;
  return isVietnameseText(title) || /[đĐ\p{M}]/u.test(name.join(" ").normalize("NFD"));
}

// "TRÍ CƯỜNG" -> "Trí Cường". Tên có chữ thường thì chữ hoa ở phần tên có thể là chữ viết tắt ("Nguyễn, AN")
const lowerCaps = (word: string) =>
  word
    .split("-")
    .map((w) => (w.length > 1 && !isInitials(w) && !/\p{Ll}/u.test(w) ? w[0] + w.slice(1).toLowerCase() : w))
    .join("-");

export type RawName = { given?: string; family: string };
/** `full` = tên viết xuôi, họ đứng trước. `sure: false` = không rõ đâu là họ, given và family giữ như trong cơ sở dữ liệu. */
export type VietnameseName = { family: string; given: string; full: string; sure: boolean };

type Order = "given first" | "family first";

// Thứ tự viết xuôi: ghép given trước family ("Trần Hoàng" + "Long") hay family trước given ("Nguyễn" + "Như Quỳnh")?
// clear = có căn cứ chắc, không chỉ dựa vào một từ vừa là họ vừa là tên
function orderOf(given: string[], family: string[], joined: boolean): { order: Order | null; clear: boolean } {
  const a = rank([...given, ...family]);
  // Tên gộp mà họ đứng cuối thì phải là họ có trong danh sách: "Văn Phạm Kim Xuyến" không phải họ Xuyến
  const b = rank([...family, ...given], !joined);
  return { order: a > b ? "given first" : b > a ? "family first" : null, clear: a !== b && Math.max(a, b) > 1 };
}

function build(name: string[], shout: boolean): VietnameseName {
  const [family, ...given] = (shout ? name.map(lowerCaps) : [lowerCaps(name[0]), ...name.slice(1)]).map((w) => w[0].toUpperCase() + w.slice(1));
  return { family, given: given.join(" "), full: [family, ...given].join(" "), sure: true };
}

/**
 * Đọc tên các tác giả của một bài. null = không phải tên người Việt, giữ cách đọc cũ.
 * Chỉ áp dụng khi tên bài hoặc chính tên đó có dấu tiếng Việt.
 */
export function readVietnameseNames(people: RawName[], title: string): (VietnameseName | null)[] {
  const read = people.map((p) => {
    const given = words(p.given);
    const family = words(p.family);
    const all = [...given, ...family];
    // Chỉ có một từ, hoặc ô họ có dấu phẩy ("Trần, Long"): không đủ để đọc
    if (all.length < 2 || !family.length || !isVietnameseName(all, title)) return null;
    // "Khoa" + "KN" (tên khoa viết tắt); "Bộ Y tế", "Đoàn Thanh niên" (tên người gộp vào một ô thì chữ nào cũng viết hoa)
    if (family.every(isInitials) || (!given.length && family.some((w) => !/^\p{Lu}/u.test(w)))) return null;
    // Gộp vào một ô: viết xuôi, hoặc viết kiểu Anh với họ đứng cuối ("Như Quỳnh Nguyễn")
    if (!given.length) return { given: family.slice(0, -1), family: family.slice(-1), joined: true, raw: p };
    return { given, family, joined: false, raw: p };
  });
  const orders = read.map((r) => r && orderOf(r.given, r.family, r.joined));
  // Một bài thường ghi mọi tác giả theo cùng một kiểu: tên chưa rõ thì theo các đồng tác giả, nếu họ đều giống nhau
  const known = new Set(orders.flatMap((o) => (o?.clear ? [o.order] : [])));
  const usual = known.size === 1 ? [...known][0]! : null;

  return read.map((r, i) => {
    if (!r) return null;
    let { order } = orders[i]!;
    if (!order && usual && rank(usual === "given first" ? [...r.given, ...r.family] : [...r.family, ...r.given]) > 0) order = usual;
    // "Vĩnh Chi" + "Mai" giữa các tên viết đảo: "Mai" có thể là tên, còn "Vĩnh" là một họ hiếm
    if (order === "family first" && usual === "given first" && !orders[i]!.clear && !/^thị$/i.test(r.given[0])) order = null;
    const shout = !/\p{Ll}/u.test([...r.given, ...r.family].join(""));
    if (order === "given first") return build([...r.given, ...r.family], shout);
    if (order === "family first") return build([...r.family, ...r.given], shout);
    const family = r.raw.family;
    const given = r.raw.given ?? "";
    return { family, given, full: [given, family].filter(Boolean).join(" "), sure: false };
  });
}

// ---------- So tác giả ----------

// Một phần tên trong trích dẫn: từ đầy đủ ("tran") hoặc chữ viết tắt ("h")
type Piece = { text: string; initial: boolean };

function pieces(name: string): Piece[] {
  const shout = !/\p{Ll}/u.test(name);
  return words(name.replace(/[.,-]/g, " ")).flatMap((w): Piece[] =>
    // "HL" trong "Trần HL" là chữ viết tắt; "LÊ" trong "LÊ HOÀNG LONG" là tên viết hoa
    /^\p{Lu}{1,4}$/u.test(w) && (w.length === 1 || !shout || !SYLLABLE.test(fold(w)))
      ? [...w].map((c) => ({ text: fold(c), initial: true }))
      : [{ text: fold(w), initial: false }],
  );
}

/**
 * Tên trong trích dẫn và tên trong cơ sở dữ liệu có phải cùng một người không? Bỏ qua dấu, chữ hoa và thứ tự:
 * "Trần Hoàng Long", "Tran, H. L." và "Long, T. H." là một người. Bên này được phép thiếu tên đệm so với bên kia.
 */
export function sameVietnameseName(cited: string, found: string): boolean {
  const c = pieces(cited);
  const f = pieces(found);
  if (!c.length || !f.length) return false;
  // Họ hoặc tên phải có đủ chữ, không chỉ tên đệm
  const ends = [f[0].text, f[f.length - 1].text];
  if (!c.some((p) => !p.initial && ends.includes(p.text))) return false;
  const left = [...f];
  let extra = 0;
  // Từ đầy đủ chọn trước, để chữ viết tắt không chiếm mất chỗ của nó
  for (const p of [...c].sort((x, y) => Number(x.initial) - Number(y.initial))) {
    const at = left.findIndex((w) => (p.initial || w.initial ? w.text[0] === p.text[0] : w.text === p.text));
    if (at >= 0) left.splice(at, 1);
    else extra++;
  }
  return !extra || !left.length;
}

/**
 * Tên người Việt viết không dấu, trong bài viết bằng tiếng Anh: given "Vu", family "Thi Thuy Dung". Ở đây không đủ căn cứ để
 * viết lại tên cho trích dẫn, nên chỉ trả về cả tên để so tác giả không phụ thuộc vào thứ tự họ tên.
 */
export function plainVietnameseName(p: RawName | undefined): string | undefined {
  const given = words(p?.given);
  const family = words(p?.family);
  const all = [...given, ...family];
  if (all.length < 2 || all.length > 7 || !syllables(all).every((w) => SYLLABLE.test(fold(w)))) return undefined;
  return [all[0], family[0], all[all.length - 1]].some((w) => PLAIN_RANK.has(fold(w))) ? all.join(" ") : undefined;
}

/** Tên như trên mà có vẻ bị đảo: từ đầu là một họ Việt, còn từ đang nằm ở chỗ của họ thì không phải ("Duc, Tran Minh"). */
export function looksSwapped(p: RawName): boolean {
  const name = plainVietnameseName(p);
  const family = words(p.family);
  const surname = words(p.given).length ? family[0] : family[family.length - 1];
  return name !== undefined && PLAIN_RANK.has(fold(name.split(" ")[0])) && !PLAIN_RANK.has(fold(surname));
}

const ONLY_INITIALS = /^(?:\p{Lu}\.?[\s-]?){1,5}$/u;

/** Tên đầy đủ của tác giả đầu trong một trích dẫn: "Trần, H. L., & Nguyễn, T." -> "Trần, H. L."; "Trần Hoàng Long (2023)" -> "Trần Hoàng Long" */
export function firstAuthorName(reference: string): string | undefined {
  // Phần tác giả hết ở năm, ngoặc, hoặc dấu chấm sau một từ đầy đủ
  const head = reference.normalize("NFC").split(/[\d("“‘'[]|(?<=\p{L}{2})\.(?:\s|$)|\s&\s|\s(?:and|và)\s|;|\bet al\b/u)[0];
  const [a = "", b = ""] = head.split(",").map((s) => s.trim());
  const isName = (s: string) => /^\p{Lu}[\p{L}.'’-]*(?:\s+\p{Lu}[\p{L}.'’-]*){0,6}$/u.test(s);
  if (!isName(a)) return undefined;
  // "Trần, H. L." hoặc "Trần, Hoàng Long"; còn "Trần Hoàng Long, Nguyễn Thị Như" thì phần sau là người khác
  // và "Trần, Nguyễn, & Lê" là ba họ
  if (b && isName(b) && (ONLY_INITIALS.test(b) || (words(a).length === 1 && RANK.get(b.toLowerCase()) !== 2))) return `${a}, ${b}`;
  return a;
}
