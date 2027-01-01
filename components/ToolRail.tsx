"use client";
// Cột tính năng bên trái nội dung, mỗi tính năng một biểu tượng (Lucy, 2027-01-01: theo phần đầu trang của ZeroGPT).
// Tên luôn hiện: cạnh biểu tượng khi màn hình rộng, dưới biểu tượng khi hẹp hơn. Dưới 1024px: dùng nút ☰.
// Danh sách mục lấy từ menu chung trong app/[locale]/layout.tsx.
import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/SiteLink";
import { splitLocale } from "@/lib/i18n";
import { useT } from "@/components/LocaleProvider";
import { MenuIcon } from "@/components/MenuIcon";

// also: những trang khác cũng thuộc mục này (đang đọc một bài thì mục Guides vẫn sáng)
export type NavLink = { href: string; label: string; also?: string[] };

export const NavLinksContext = createContext<NavLink[]>([]);

export function useNavLinks() {
  const links = useContext(NavLinksContext);
  // Đường dẫn không kèm ngôn ngữ, để so với href của từng mục
  const path = splitLocale(usePathname() ?? "/").path;
  const isActive = ({ href, also = [] }: NavLink) => [href, ...also].some((h) => path === h || path.startsWith(`${h}/`));
  return { links, path, isActive };
}

function ToolRail() {
  const t = useT();
  const { links, path, isActive } = useNavLinks();
  const rail = useRef<HTMLElement>(null);
  const lastTop = useRef<number | null>(null);

  // Chuyển trang: ô xanh trượt từ mục cũ sang mục vừa chọn
  useLayoutEffect(() => {
    const on = rail.current?.querySelector<HTMLElement>("a.on");
    const from = lastTop.current;
    lastTop.current = on?.offsetTop ?? null;
    if (!on || from === null || from === on.offsetTop || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    on.animate([{ transform: `translateY(${from - on.offsetTop}px)` }, { transform: "none" }], {
      duration: 280,
      easing: "cubic-bezier(.3,.9,.3,1)",
      pseudoElement: "::before",
    });
  }, [path]);

  return (
    <nav ref={rail} className="rail" aria-label={t("Tools", "Tính năng")}>
      {links.map((l) => {
        const active = isActive(l);
        // Trang chủ có sẵn ô Kiểm tra trích dẫn, nên mục này sáng ở cả trang chủ
        const lit = active || (path === "/" && l.href === "/tools/reference-check");
        return (
          <Link key={l.href} href={l.href} className={lit ? "on" : undefined} aria-current={active ? "page" : undefined}>
            <MenuIcon href={l.href} />
            <span>{l.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// Trang rộng (lưới bài viết, trang quản trị): nội dung nhích sang phải, chừa chỗ cho cột
const WIDE = /^\/(?:guides|topics|tags|library|forum|admin|tools\/?$)/;

// Mọi trang dùng chung một cột, cùng chỗ với trang chủ (cạnh khung trắng), nên bấm sang trang khác cột vẫn đứng yên
// (Lucy, 2027-01-01: "để yên cho dễ di chuyển"). Trang chủ: cột cuộn đi cùng khung; trang khác: cột đi theo khi cuộn.
export function PageRail() {
  const { path } = useNavLinks();
  return (
    <div className={`page-rail${path === "/" ? " at-home" : WIDE.test(path) ? " at-wide" : ""}`}>
      <ToolRail />
    </div>
  );
}
