// Quy định trình bày. Mỗi khoa một kiểu, nên các mẫu dưới đây chỉ để điền nhanh rồi người dùng sửa lại.
// Số liệu đọc từ văn bản ở "source" ngày 1/1/2027. Thêm mẫu mới thì phải có link văn bản gốc.
export type Rule = {
  font: string;
  sizeFrom: number | null;
  sizeTo: number | null;
  line: number | null;
  top: number | null;
  bottom: number | null;
  left: number | null;
  right: number | null;
};

export const NO_RULE: Rule = { font: "", sizeFrom: null, sizeTo: null, line: null, top: null, bottom: null, left: null, right: null };

const TNR = "Times New Roman";

// english: tên hiện ở bản tiếng Anh. Mẫu không có tên này là của trường ở Việt Nam, chỉ hiện ở bản tiếng Việt.
export const PRESETS: { id: string; name: string; english?: string; source: string; rule: Rule }[] = [
  {
    id: "tdtu-qtkd",
    name: "ĐH Tôn Đức Thắng, khoa Quản trị kinh doanh",
    source: "https://fba.tdtu.edu.vn/sites/fba/files/upload-images/Programs/Final_Huong%20dan%20trinh%20bay%20KL%2CLV%2CLA.pdf",
    rule: { font: TNR, sizeFrom: 13, sizeTo: 13, line: 1.5, top: 3.5, bottom: 3, left: 3.5, right: 2 },
  },
  {
    id: "neu-cntt",
    name: "ĐH Kinh tế Quốc dân, khoa Công nghệ thông tin",
    source: "https://fit.neu.edu.vn/post/mot-so-quy-dinh-viet-bao-cao-khoa-luan",
    rule: { font: TNR, sizeFrom: 13, sizeTo: 13, line: 1.3, top: 2.5, bottom: 2.5, left: 3.5, right: 2.5 },
  },
  {
    id: "ufm-marketing",
    name: "ĐH Tài chính Marketing, khoa Marketing (bản 2018)",
    source: "https://khoamarketing.ufm.edu.vn/Resources/Docs/SubDomain/khoamarketing/TTTN/qui%20dinh%20trinh%20bay%202018.pdf",
    rule: { font: TNR, sizeFrom: 13, sizeTo: 13, line: 1.5, top: 3, bottom: 3.5, left: 3.5, right: 2 },
  },
  {
    id: "hcmus-cttt",
    name: "ĐH Khoa học Tự nhiên TP.HCM, chương trình tiên tiến (bản 2022)",
    source: "https://www.ctda.hcmus.edu.vn/wp-content/uploads/2022/06/CTTT_Quy-dinh-trinh-bay-KLTN-1.pdf",
    rule: { font: TNR, sizeFrom: 13, sizeTo: 13, line: 1.5, top: 3, bottom: 3.5, left: 3.5, right: 2 },
  },
  {
    id: "hus-diachat",
    name: "ĐH Khoa học Tự nhiên Hà Nội, khoa Địa chất (bản 2023)",
    source: "https://geology.hus.vnu.edu.vn/wp-content/uploads/2023/03/Signed.Signed.Huong-dan-to-chuc-va-cham-khoa-luan-tot-nghiep-nam-hoc-2022-2023.signed.pdf",
    rule: { font: TNR, sizeFrom: 13, sizeTo: 14, line: 1.3, top: 2.5, bottom: 3, left: 3.5, right: 2 },
  },
  {
    id: "qnu-qtkd",
    name: "ĐH Quy Nhơn, FBA (bản 2024)",
    source: "https://fba.qnu.edu.vn/Resources/Docs/Subdomain/fba/KhanhNewFolder/th%E1%BB%B1c%20t%E1%BA%ADp%20v%C3%A0%20kh%C3%B3a%20lu%E1%BA%ADn%202024/FBA.%20Quy%20%C4%91%E1%BB%8Bnh%20h%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20KLTN%202024.pdf",
    rule: { font: TNR, sizeFrom: 13, sizeTo: 13, line: 1.15, top: 2, bottom: 3, left: 3, right: 2 },
  },
  {
    // APA cho chọn nhiều phông (Calibri 11, Arial 11...). Mẫu này lấy Times New Roman 12; 1 inch = 2,54 cm
    id: "apa7",
    name: "APA 7, cho bài viết bằng tiếng Anh",
    english: "APA 7 with Times New Roman 12",
    source: "https://libguides.fau.edu/apa-boot-camp/formatting",
    rule: { font: TNR, sizeFrom: 12, sizeTo: 12, line: 2, top: 2.54, bottom: 2.54, left: 2.54, right: 2.54 },
  },
];
