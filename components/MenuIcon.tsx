// Biểu tượng của từng mục ở menu bên trái, mỗi mục một màu lấy từ bảng màu có sẵn (.mi-... trong globals.css).
// Chọn theo đường dẫn nên thêm mục mới vào menu (app/[locale]/layout.tsx) thì thêm hình ở đây; chưa có hình thì dùng dấu chấm.
const ICONS: Record<string, { tone: string; shape: React.ReactNode }> = {
  // Danh mục tài liệu tham khảo, kèm dấu tick
  "/tools/reference-check": { tone: "blue", shape: <path d="M4 6h16M4 11.5h16M4 17h5M12.5 17l3 3 5.5-5.5" /> },
  // Kính lúp soi một bài nghiên cứu
  "/tools/paper-check": {
    tone: "purple",
    shape: (
      <>
        <path d="M18 9V7l-4-4H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21H10M8.5 8H12M8.5 12H10" />
        <circle cx="15" cy="15" r="3.5" />
        <path d="m17.6 17.6 3.4 3.4" />
      </>
    ),
  },
  // Mũ tốt nghiệp
  "/tools/thesis-check": {
    tone: "green",
    shape: (
      <>
        <path d="M12 4.5 2.5 9 12 13.5 21.5 9z" />
        <path d="M6.5 11v5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-5M21.5 9v6" />
      </>
    ),
  },
  // Sách mở
  "/guides": {
    tone: "orange",
    shape: <path d="M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14" />,
  },
  "/forum": {
    tone: "blue",
    shape: <path d="M4 5h16v11h-8l-4.5 4v-4H4zM8 9h8M8 12h5" />,
  },
  "/about": {
    tone: "grey",
    shape: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11.5V16M12 8v.01" />
      </>
    ),
  },
  // Dấu trang
  "/my-lists": {
    tone: "green",
    shape: <path d="M6 4h12v17l-6-4.5L6 21z" />,
  },
  "/admin": {
    tone: "grey",
    shape: (
      <>
        <path d="M4 7h7M17 7h3M4 17h3M13 17h7" />
        <circle cx="14" cy="7" r="2.5" />
        <circle cx="10" cy="17" r="2.5" />
      </>
    ),
  },
};

export function MenuIcon({ href }: { href: string }) {
  const { tone, shape } = ICONS[href] ?? { tone: "grey", shape: <circle cx="12" cy="12" r="3" /> };
  return (
    <span className={`mi mi-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {shape}
      </svg>
    </span>
  );
}
