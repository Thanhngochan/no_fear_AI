"use client";
// Vercel Web Analytics: đếm lượt xem trang, không cookie theo dõi, không gắn với IP.
// Bỏ hết phần ?query khỏi URL trước khi gửi: ô Paper Check (?q=) có thể chứa
// chữ người đọc tự gõ, và link đăng nhập có mã (?code=). Chỉ cần biết trang nào được xem.
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

function stripQuery(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/auth")) return null;
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={stripQuery} />;
}
