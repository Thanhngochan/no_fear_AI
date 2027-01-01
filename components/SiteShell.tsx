"use client";
// Khung chung của mọi trang: phần trên chỉ có logo (trái), đăng nhập và ngôn ngữ (phải); các tính năng là menu dọc bên trái.
// Màn hình hẹp (dưới 1024px): menu bên trái thu gọn sau nút ☰, tự đóng khi chuyển trang hoặc bấm Esc.
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { splitLocale } from "@/lib/i18n";
import { useT } from "@/components/LocaleProvider";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LogoMark } from "@/components/Logo";
import { MenuIcon } from "@/components/MenuIcon";

// also: những trang khác cũng thuộc mục này (đang đọc một bài thì mục Guides vẫn sáng)
export type NavLink = { href: string; label: string; also?: string[] };

type Props = {
  links: NavLink[];
  /** Nút đăng nhập hoặc đăng xuất, ở góc phải phía trên */
  account: React.ReactNode;
  /** Lời chào người đã đăng nhập, ở cuối menu */
  greeting?: React.ReactNode;
  children: React.ReactNode;
};

export function SiteShell({ links, account, greeting, children }: Props) {
  const t = useT();
  // Đường dẫn không kèm ngôn ngữ, để so với href của từng mục menu
  const pathname = splitLocale(usePathname() ?? "/").path;
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const toggler = useRef<HTMLButtonElement>(null);

  // Đã chuyển sang trang khác => đóng menu
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggler.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = ({ href, also = [] }: NavLink) => [href, ...also].some((h) => pathname === h || pathname.startsWith(`${h}/`));

  return (
    <>
      <header className="top">
        <button
          ref={toggler}
          type="button"
          className="navbar-toggler"
          aria-controls="site-menu"
          aria-expanded={open}
          aria-label={open ? t("Close menu", "Đóng menu") : t("Open menu", "Mở menu")}
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true">{open ? "✕" : "☰"}</span>
        </button>
        <Link className="logo" href="/">
          <LogoMark />
          <span>No Fear AI</span>
        </Link>
        <div className="who">
          {account}
          <LanguageSwitch />
        </div>
      </header>
      <div className="shell">
        <div id="site-menu" className={`side${open ? " show" : ""}`}>
          <nav className="main" aria-label={t("Main", "Menu chính")}>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={isActive(l) ? "on" : undefined}
                aria-current={isActive(l) ? "page" : undefined}
              >
                <MenuIcon href={l.href} />
                {l.label}
              </Link>
            ))}
          </nav>
          {greeting ? <p className="side-hi">{greeting}</p> : null}
        </div>
        <div className="page">{children}</div>
      </div>
    </>
  );
}
