// Test cho chữ hoa trong tên bài tiếng Việt khi chép APA. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { sentenceCase } from "./sentence-case";

const check = (cases: [string, string][]) => {
  for (const [title, expected] of cases) assert.deepEqual(sentenceCase(title), { text: expected, changed: true });
};

// Tên bài chép từ Crossref ngày 2026-12-27
test("Tên bài thật viết hoa toàn bộ: giữ chữ hoa ở địa danh, tên trường, tên ngôn ngữ", () => {
  check([
    ["NÂNG CAO CHẤT LƯỢNG GIÁO DỤC ĐẠI HỌC Ở VIỆT NAM TRONG BỐI CẢNH HỘI NHẬP HIỆN NAY", "Nâng cao chất lượng giáo dục đại học ở Việt Nam trong bối cảnh hội nhập hiện nay"],
    ["CÁC YẾU TỐ ẢNH HƯỞNG ĐẾN Ý ĐỊNH MUA LẠI TRỰC TUYẾN CỦA SINH VIÊN TẠI THÀNH PHỐ HỒ CHÍ MINH", "Các yếu tố ảnh hưởng đến ý định mua lại trực tuyến của sinh viên tại Thành phố Hồ Chí Minh"],
    ["NGHIÊN CỨU CÁC YẾU TỐ ẢNH HƯỞNG ĐẾN QUYẾT ĐỊNH MUA HÀNG TRỰC TUYẾN TRÊN SHOPEE CỦA SINH VIÊN TRƯỜNG ĐẠI HỌC ĐỒNG THÁP", "Nghiên cứu các yếu tố ảnh hưởng đến quyết định mua hàng trực tuyến trên Shopee của sinh viên Trường Đại học Đồng Tháp"],
    ["DẠY TIẾNG ANH THEO DỰ ÁN TRONG TRƯỜNG TRUNG HỌC Ở VIỆT NAM, VẤN ĐỀ VÀ GIẢI PHÁP", "Dạy tiếng Anh theo dự án trong trường trung học ở Việt Nam, vấn đề và giải pháp"],
    ["ĐIỀU TRA TÌNH HÌNH SẢN XUẤT VÀ SỬ DỤNG GIỐNG LÚA TRÊN ĐẤT PHÙ SA HUYỆN LỆ THUỶ, TỈNH QUẢNG BÌNH", "Điều tra tình hình sản xuất và sử dụng giống lúa trên đất phù sa huyện Lệ Thuỷ, tỉnh Quảng Bình"],
    ["ẢNH HƯỞNG CỦA CHATGPT ĐẾN TƯ DUY GIẢI QUYẾT VẤN ĐỀ CỦA SINH VIÊN TRƯỜNG ĐẠI HỌC HÀNG HẢI VIỆT NAM", "Ảnh hưởng của ChatGPT đến tư duy giải quyết vấn đề của sinh viên Trường Đại học Hàng hải Việt Nam"],
    ["ĐẶC ĐIỂM HÌNH THÁI CỦA ẾCH XANH (GüNTHER, 1876) Ở VÙNG A LƯỚI, TỈNH THỪA THIÊN HUẾ", "Đặc điểm hình thái của ếch xanh (günther, 1876) ở vùng a lưới, tỉnh Thừa Thiên Huế"],
  ]);
});

test("Từ trùng với địa danh thì không viết hoa bừa", () => {
  check([
    ["GIÁO DỤC ĐẠI HỌC VIỆT NAM VÌ HÒA BÌNH VÀ PHÁT TRIỂN", "Giáo dục đại học Việt Nam vì hòa bình và phát triển"],
    ["DU LỊCH CỘNG ĐỒNG Ở TỈNH HOÀ BÌNH", "Du lịch cộng đồng ở tỉnh Hoà Bình"],
    ["NGHIÊN CỨU HẢI DƯƠNG HỌC Ở THÁI BÌNH DƯƠNG", "Nghiên cứu hải dương học ở Thái Bình Dương"],
    ["CÁC TRƯỜNG ĐẠI HỌC HÀ NỘI ĐỔI MỚI", "Các trường đại học Hà Nội đổi mới"],
    ["CÁC HUYỆN MIỀN NÚI, TỈNH QUẢNG NAM", "Các huyện miền núi, tỉnh Quảng Nam"],
    ["VẤN ĐỀ XÃ HỘI, TỈNH HÀ NAM", "Vấn đề xã hội, tỉnh Hà Nam"],
    ["CHĂM SÓC THAI NHI CHO THẾ HỆ Z", "Chăm sóc thai nhi cho thế hệ Z"],
  ]);
});

test("Tên bài viết hoa chữ đầu mỗi từ cũng giữ địa danh; tên bài đã viết đúng thì không đổi", () => {
  check([["Phát Triển Du Lịch Bền Vững Ở Việt Nam", "Phát triển du lịch bền vững ở Việt Nam"]]);
  const right = "Nâng cao chất lượng đào tạo giáo dục đại học tại Học viện Hành chính Quốc gia";
  assert.deepEqual(sentenceCase(right), { text: right, changed: false });
});
