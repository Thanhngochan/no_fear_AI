// Trang "About": câu chuyện người sáng lập, Reference Check, và cách kiểm chứng bài viết (minh bạch biên tập).
// Câu chuyện người sáng lập chỉ dùng điều Lucy đã kể. Lucy xác nhận 2026-12-19: giữ tên "Lucy", câu "not sponsored" là đúng. Bản tiếng Việt dùng tên "Hân" (Lucy yêu cầu 2026-12-27).
// Đối tượng của trang (Lucy, 2026-12-27): sinh viên và người làm nghiên cứu. Lucy là sinh viên, đừng viết như thể Lucy làm nghiên cứu.
// Nội dung nằm ở content-en.tsx và content-vi.tsx: sửa một bản thì sửa cả bản kia, rồi đổi UPDATED.
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n-server";
import { AboutEn } from "./content-en";
import { AboutVi } from "./content-vi";

const UPDATED = "2026-12-29T00:00:00Z";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = translator(locale);
  return pageMeta({
    locale,
    title: t("About No Fear AI: for students and researchers", "Về No Fear AI: cho sinh viên và người làm nghiên cứu"),
    description: t(
      "Why a student built No Fear AI, how Reference Check shows which references can't be found, and how every article is sourced and checked.",
      "Vì sao một sinh viên làm ra No Fear AI, công cụ kiểm tra trích dẫn cho biết nguồn nào không tìm thấy ra sao, và mỗi bài viết được dẫn nguồn, kiểm chứng thế nào.",
    ),
    path: "/about",
  });
}

export default async function AboutPage() {
  return (await getLocale()) === "vi" ? <AboutVi updated={UPDATED} /> : <AboutEn updated={UPDATED} />;
}
