// Tên bài tiếng Việt viết hoa toàn bộ ("... Ở VIỆT NAM") -> chữ thường cho APA, nhưng giữ chữ hoa ở địa danh,
// tên trường, tên ngôn ngữ. Chỉ dùng danh sách và quy tắc dưới đây, không đoán: tên nào không có trong đó thì viết thường,
// và người dùng vẫn được nhắc xem lại (cite-apa.ts).

// Viết đúng chữ hoa như dưới đây. Sai chữ hoa ở đây là sai trong trích dẫn.
const PLACES = `Việt Nam|Hà Nội|Hồ Chí Minh|Sài Gòn|Đà Nẵng|Hải Phòng|Cần Thơ|Thừa Thiên Huế|Thừa Thiên - Huế|Huế
An Giang|Bà Rịa - Vũng Tàu|Bà Rịa|Vũng Tàu|Bắc Giang|Bắc Kạn|Bạc Liêu|Bắc Ninh|Bến Tre|Bình Dương|Bình Phước|Bình Thuận|Cà Mau|Đắk Lắk|Đắk Nông|Đăk Lăk|Đăk Nông|Điện Biên|Đồng Nai|Đồng Tháp
Gia Lai|Hà Giang|Hà Nam|Hà Tĩnh|Hậu Giang|Hưng Yên|Khánh Hòa|Kiên Giang|Kon Tum|Lai Châu|Lâm Đồng|Lạng Sơn|Lào Cai|Long An|Nam Định|Nghệ An|Ninh Bình|Ninh Thuận|Phú Thọ|Phú Yên
Quảng Bình|Quảng Nam|Quảng Ngãi|Quảng Ninh|Quảng Trị|Sóc Trăng|Sơn La|Tây Ninh|Thái Nguyên|Thanh Hóa|Tiền Giang|Trà Vinh|Tuyên Quang|Vĩnh Long|Vĩnh Phúc|Yên Bái
Biên Hòa|Buôn Ma Thuột|Đà Lạt|Hạ Long|Hội An|Nha Trang|Phan Thiết|Phú Quốc|Quy Nhơn|Thủ Đức|Tây Nguyên|sông Cửu Long|sông Hồng|sông Mê Kông|Biển Đông|Thái Bình Dương|miền Bắc|miền Trung|miền Nam
Đông Nam Á|Đông Á|châu Á|châu Âu|châu Phi|châu Mỹ|châu Úc|Trung Quốc|Hàn Quốc|Nhật Bản|Hoa Kỳ|Đài Loan|Thái Lan|Campuchia|Ấn Độ|Hồng Kông|nước Mỹ|nước Anh|nước Pháp|nước Đức|nước Nga|nước Lào`
  .split(/[|\n]/)
  .map((s) => s.trim());

// Trùng với từ thường ("hòa bình", "cao bằng", "hải dương học"): chỉ tính khi đứng sau "tỉnh" hoặc "thành phố"
const PLACES_AFTER_UNIT = ["Hòa Bình", "Cao Bằng", "Bình Định", "Hải Dương", "Thái Bình", "Vinh"];

const OTHER_NAMES = `Đảng Cộng sản Việt Nam|Hồ Chí Minh|chữ Hán|chữ Nôm|người Việt|người Khmer|người Chăm|người Mường|người Tày|người Nùng
dân tộc Khmer|dân tộc Chăm|dân tộc Mường|dân tộc Tày|dân tộc Nùng|dân tộc Thái|dân tộc Dao|dân tộc Mông
tiếng Việt|tiếng Anh|tiếng Pháp|tiếng Nhật|tiếng Trung|tiếng Hàn|tiếng Đức|tiếng Nga|tiếng Hoa|tiếng Thái|tiếng Khmer
Shopee|Lazada|TikTok|Zalo|MoMo|ChatGPT|COVID-19|Covid-19`
  .split(/[|\n]/)
  .map((s) => s.trim());

// Phần tên trường đứng giữa "đại học" và địa danh: "Đại học Sư phạm Hà Nội"
const FIELDS =
  "quốc gia|sư phạm|kinh tế|y dược|y khoa|y|dược|khoa học|bách khoa|ngoại ngữ|ngoại thương|nông lâm|nông nghiệp|công nghiệp|công nghệ|kỹ thuật|kiến trúc|xây dựng|luật|văn hóa|hàng hải|tài chính|ngân hàng|thủy lợi|giao thông vận tải";

// "hoà" và "hòa", "thuỷ" và "thủy" là hai cách bỏ dấu của cùng một chữ. Độ dài chuỗi không đổi.
const TONES: Record<string, string> = {
  oà: "òa", oá: "óa", oả: "ỏa", oã: "õa", oạ: "ọa", oè: "òe", oé: "óe", oẻ: "ỏe", oẽ: "õe", oẹ: "ọe", uỳ: "ùy", uý: "úy", uỷ: "ủy", uỹ: "ũy", uỵ: "ụy",
};
const key = (s: string) => s.toLowerCase().replace(/o[àáảãạèéẻẽẹ]|u[ỳýỷỹỵ]/g, (m) => TONES[m]);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Tên dài đứng trước, để "Thái Bình Dương" không bị đọc là "Thái Bình"
const anyOf = (names: string[]) => [...names].sort((a, b) => b.length - a.length).map((n) => escape(key(n))).join("|");
const whole = (pattern: string) => new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${pattern})(?![\p{L}\p{N}])`, "gu");

const NAMES = [...PLACES, ...OTHER_NAMES];
const CASED = new Map(NAMES.map((n) => [key(n), n]));
const NAME = whole(anyOf(NAMES));
const AFTER_UNIT = new RegExp(String.raw`(?<=(?<![\p{L}\p{N}])(?:tỉnh|thành phố|tp\.?) )(?:${anyOf(PLACES_AFTER_UNIT)})(?![\p{L}\p{N}])`, "gu");
// "các trường đại học ở ...", "giáo dục đại học Việt Nam" nói về đại học nói chung, không phải tên một trường
const SCHOOL = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(?<!(?:các|những|số|nhiều|giáo dục|hệ thống|bậc) (?:trường )?)(trường )?(đại học|học viện|cao đẳng)((?: (?:${key(FIELDS)}))*) (?=(?:thành phố |tp\.? ?)?(?:hcm|${anyOf(PLACES)})(?![\p{L}\p{N}]))(?!việt nam(?<=^.*(?:đại học|học viện|cao đẳng) việt nam))`,
  "gu",
);
const UNIT = "xã|phường|thị trấn|thị xã|huyện|quận|thành phố";
// "xã Phong Sơn, huyện Phong Điền, tỉnh Thừa Thiên Huế": cả chuỗi là địa chỉ, nên phần đứng giữa đơn vị và dấu phẩy là tên riêng
const PROVINCE = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:tỉnh|thành phố|tp\.?) (?=(?:${anyOf([...PLACES, ...PLACES_AFTER_UNIT])})(?![\p{L}\p{N}]))`, "gu");
const NOT_A_NAME = "hội|miền|ven|vùng|trung du|đồng bằng|của|và|trên|thuộc|ở|tại|đảo|nghèo|nông thôn";
const ADDRESS = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(?<!(?:các|những|số|nhiều|\d) )(?:${UNIT}) (?!(?:${NOT_A_NAME})(?![\p{L}]))((?:(?!(?:${UNIT}|tỉnh)(?![\p{L}]))\p{L}+)(?: (?!(?:${UNIT}|tỉnh)(?![\p{L}]))\p{L}+){0,2}), $`,
  "u",
);

/** Viết hoa lại tên riêng trong một chuỗi đã viết thường. Chỉ đổi chữ hoa, không đổi chữ nào khác. */
export function capitaliseVietnameseNames(lower: string): string {
  const text = key(lower);
  const upper = new Set<number>();
  const firstLetters = (from: number, words: string) => {
    for (const m of words.matchAll(/\p{L}+/gu)) upper.add(from + m.index);
  };

  for (const m of text.matchAll(NAME)) {
    const cased = CASED.get(m[0])!;
    for (let i = 0; i < cased.length; i++) if (/\p{Lu}/u.test(cased[i])) upper.add(m.index + i);
  }
  for (const m of text.matchAll(AFTER_UNIT)) firstLetters(m.index, m[0]);
  // Tên chính thức là "Thành phố Hồ Chí Minh"; các nơi khác thì "thành phố Đà Nẵng"
  for (const m of text.matchAll(whole("thành phố hồ chí minh"))) upper.add(m.index);
  for (const m of text.matchAll(whole(String.raw`tp\.? ?hcm`))) for (let i = 0; i < m[0].length; i++) upper.add(m.index + i);
  for (const m of text.matchAll(SCHOOL)) {
    upper.add(m.index);
    let at = m.index + (m[1]?.length ?? 0);
    upper.add(at);
    at += m[2].length;
    for (const f of m[3].matchAll(new RegExp(String.raw`(?<= )(?:${key(FIELDS)})(?= |$)`, "gu"))) upper.add(at + f.index);
  }
  for (const m of text.matchAll(PROVINCE)) {
    let end = m.index;
    for (let part = text.slice(0, end).match(ADDRESS); part; part = text.slice(0, end).match(ADDRESS)) {
      end = part.index!;
      firstLetters(end + part[0].length - 2 - part[1].length, part[1]);
    }
  }
  return [...lower].map((c, i) => (upper.has(i) ? c.toUpperCase() : c)).join("");
}
