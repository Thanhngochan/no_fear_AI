"use client";
// Khung chung của mọi trang. Phần trên: logo bên trái; ngôn ngữ, đăng nhập và nút ☰ bên phải.
// Nút ☰ mở danh sách mọi mục, tự đóng khi chuyển trang, bấm Esc hoặc bấm ra ngoài. Cột tính năng bên trái: ToolRail.tsx.
import Link from "@/components/SiteLink";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LogoMark } from "@/components/Logo";
import { splitLocale } from "@/lib/i18n";
import { MenuIcon } from "@/components/MenuIcon";
import { NavLinksContext, PageRail, useNavLinks, type NavLink } from "@/components/ToolRail";

export type { NavLink };

type Props = {
  links: NavLink[];
  /** Nút đăng nhập hoặc đăng xuất */
  account: React.ReactNode;
  /** Mục Admin và lời chào người đã đăng nhập, ở cuối menu ☰ */
  member?: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
};

export function SiteShell({ links, account, member, footer, children }: Props) {
  const atHome = splitLocale(usePathname() ?? "/").path === "/";
  const [scrolled, setScrolled] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  // Cuộn khỏi đầu trang thì thanh trên có nền, để chữ bên dưới không lẫn vào
  useEffect(() => {
    if (!top.current) return;
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting));
    io.observe(top.current);
    return () => io.disconnect();
  }, []);

  return (
    <NavLinksContext value={links}>
      <div ref={top} className="page-top" />
      <header className={`top${atHome ? " at-home" : ""}${scrolled ? " scrolled" : ""}`}>
        <Link className="logo" href="/">
          <LogoMark size={40} />
          <span>
            No Fear <b>AI</b>
          </span>
        </Link>
        <div className="who">
          <LanguageSwitch />
          <div className="who-account">{account}</div>
          <SiteMenu account={account} member={member} />
        </div>
      </header>
      <div className="with-rail">
        <PageRail />
        {children}
      </div>
      {footer}
    </NavLinksContext>
  );
}

function SiteMenu({ account, member }: Pick<Props, "account" | "member">) {
  const t = useT();
  const { links, isActive } = useNavLinks();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const box = useRef<HTMLDivElement>(null);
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
    const onPointer = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={box}>
      <button
        ref={toggler}
        type="button"
        className="navbar-toggler"
        aria-controls="site-menu"
        aria-expanded={open}
        aria-label={open ? t("Close menu", "Đóng menu") : t("Open menu", "Mở menu")}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M6 6l12 12M18 6 6 18" : "M3 6h18M3 12h18M3 18h18"} />
        </svg>
      </button>
      <div id="site-menu" className={`site-menu${open ? " show" : ""}`}>
        <nav className="main" aria-label={t("Main", "Menu chính")}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l) ? "on" : undefined} aria-current={isActive(l) ? "page" : undefined}>
              <MenuIcon href={l.href} />
              {l.label}
            </Link>
          ))}
          {member}
        </nav>
        {/* Điện thoại: nút đăng nhập nằm ở đây cho phần trên đỡ chật */}
        <div className="menu-account">{account}</div>
      </div>
    </div>
  );
}
