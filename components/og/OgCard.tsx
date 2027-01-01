// Khung ảnh xem trước 1200x630 khi chia sẻ link (dùng trong các file opengraph-image.tsx)
import { LOGO_N, LOGO_TICK } from "@/components/Logo";

export const OG_SIZE = { width: 1200, height: 630 };

export function OgCard({ eyebrow, title, footer }: { eyebrow: string; title: string; footer: string }) {
  const size = title.length > 90 ? 52 : title.length > 55 ? 64 : 76;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#2340e0",
        color: "#ffffff",
        padding: "64px 72px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 700 }}>
        {/* Nền ảnh đã là xanh cobalt, nên ô logo đổi thành trắng và chữ N thành xanh */}
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
          <rect width="64" height="64" rx="15" fill="#ffffff" />
          <path d={LOGO_N} stroke="#2340e0" />
          <path d={LOGO_TICK} stroke="#ff7a1a" />
        </svg>
        No Fear AI
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 28, color: "#ffb27a", fontWeight: 600 }}>{eyebrow}</div>
        <div style={{ display: "flex", fontSize: size, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
      </div>
      <div style={{ display: "flex", fontSize: 28, color: "#dfe5ff" }}>{footer}</div>
    </div>
  );
}
