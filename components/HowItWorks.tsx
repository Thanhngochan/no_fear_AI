"use client";
// "Cách dùng" / "How it works": lời của Lucy, giữ nguyên văn. Tên nút ở bước 2 phải giống nút thật trong ReferenceCheckForm.
// Câu "Only your reference list is sent for checking..." nằm ngay cạnh nút trong form nên không lặp lại ở đây.
import { useT } from "@/components/LocaleProvider";

export function HowItWorks() {
  const t = useT();
  return (
    <section className="how" aria-labelledby="how-h">
      <h2 id="how-h">{t("How it works", "Cách dùng")}</h2>
      <ol>
        <li>
          {t(
            "Paste your whole essay, including the reference list at the end. Just the list works too.",
            "Dán cả bài, gồm danh sách nguồn ở cuối. Chỉ có danh sách nguồn cũng được.",
          )}
        </li>
        <li>
          {t(
            "Click “Check”. Anything to fix shows at the top.",
            "Bấm “Kiểm tra”. Các chỗ cần sửa sẽ hiện trên cùng.",
          )}
        </li>
        <li>
          {t(
            "Compare your sentence with the source's summary, fix it, then copy your list in APA 7th or Harvard.",
            "So câu bạn viết với tóm tắt của nguồn, sửa lại, rồi chép danh sách APA 7th hoặc Harvard.",
          )}
        </li>
      </ol>
      {/* Điện thoại chỉ hiện 3 bước; câu này vẫn có ở từng nguồn "Không tìm thấy" trong kết quả */}
      <p className="how-note">
        {t(
          "“Not found” doesn't always mean fake. Search the title on Google Scholar.",
          "“Không tìm thấy” chưa chắc là nguồn giả. Hãy tìm lại tên bài trên Google Scholar.",
        )}
      </p>
    </section>
  );
}
