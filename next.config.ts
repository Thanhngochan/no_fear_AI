import type { NextConfig } from "next";

// Các "security headers" cơ bản: trình duyệt sẽ áp dụng cho mọi trang.
const securityHeaders = [
  // Không cho trang web khác nhúng blog vào <iframe> (chống clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  // Trình duyệt không được "đoán" loại file
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Chỉ gửi tên miền (không gửi cả đường dẫn) khi người đọc bấm link ra ngoài
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Tắt các quyền blog không cần dùng
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  experimental: {
    // Quay lại trang vừa xem trong vòng 1 phút thì mở ngay, không hỏi lại máy chủ
    staleTimes: { dynamic: 60 },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
