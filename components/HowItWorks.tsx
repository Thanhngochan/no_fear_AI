// "Cách dùng" / "How it works": 3 bước cho người mới.
// Tên nút ở bước 2 phải giống hệt nút trong components/ReferenceCheckForm.tsx.
// Chỉ viết những gì ô dán đang làm được thật.
import { getT } from "@/lib/i18n-server";

export async function HowItWorks() {
  const t = await getT();
  return (
    <section className="how" aria-labelledby="how-h">
      <h2 className="sub" id="how-h">{t("How it works", "Cách dùng")}</h2>
      <ol className="how-steps">
        <li>{t("Paste the reference list from the end of your essay.", "Dán danh sách nguồn ở cuối bài của bạn.")}</li>
        <li>
          {t(
            <>Click “Check references”. Each source is marked, so you see which ones to fix.</>,
            <>Bấm “Kiểm tra trích dẫn”. Mỗi nguồn được đánh dấu để bạn biết nguồn nào cần sửa.</>,
          )}
        </li>
        <li>
          {t(
            "Read the source's summary, fix what's wrong, then copy your list in APA 7th or Harvard.",
            "Đọc tóm tắt của nguồn, sửa lại, rồi chép danh sách APA 7th hoặc Harvard.",
          )}
        </li>
      </ol>
      {/* Điện thoại chỉ hiện 3 bước */}
      <p className="how-note">
        {t(
          "“Not found” doesn't always mean fake. Search the title on Google Scholar.",
          "“Không tìm thấy” chưa chắc là nguồn giả. Hãy tìm lại tên bài trên Google Scholar.",
        )}
      </p>
    </section>
  );
}
