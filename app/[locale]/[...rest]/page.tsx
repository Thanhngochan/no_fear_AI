// Địa chỉ không có thật (/abc, /vi/abc): hiện trang 404 trong khung web, đúng ngôn ngữ đang đọc.
import { notFound } from "next/navigation";

export default function UnknownPage() {
  notFound();
}
