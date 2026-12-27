"use client";
// Thanh menu chính. Màn hình hẹp: thu gọn sau nút ☰ (kiểu navbar-collapse của Bootstrap),
// không cần tải thư viện Bootstrap. Menu tự đóng khi chuyển trang hoặc bấm Esc.
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { splitLocale } from "@/lib/i18n";
import { useT } from "@/components/LocaleProvider";
import { LanguageSwitch } from "@/components/LanguageSwitch";

// also: những trang khác cũng thuộc mục này (đang đọc một bài thì mục Guides vẫn sáng)
export type NavLink = { href: string; label: string; also?: string[] };

export function SiteNav({ links, children }: { links: NavLink[]; children: React.ReactNode }) {
  const t = useT();
  // Đường dẫn không kèm ngôn ngữ, để so với href của từng mục menu
  const pathname = splitLocale(usePathname() ?? "/").path;
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Đã chuyển sang trang khác => đóng menu
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = ({ href, also = [] }: NavLink) => [href, ...also].some((h) => pathname === h || pathname.startsWith(`${h}/`));

  return (
    <>
      <LanguageSwitch />
      <button
        type="button"
        className="navbar-toggler"
        aria-controls="site-menu"
        aria-expanded={open}
        aria-label={open ? t("Close menu", "Đóng menu") : t("Open menu", "Mở menu")}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">{open ? "✕" : "☰"}</span>
      </button>
      <div id="site-menu" className={`navbar-collapse${open ? " show" : ""}`}>
        <nav className="main" aria-label={t("Main", "Menu chính")}>
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={isActive(l) ? "on" : undefined}
              aria-current={isActive(l) ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="who">{children}</div>
      </div>
    </>
  );
}
