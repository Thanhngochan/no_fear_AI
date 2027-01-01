"use client";
// Cột tính năng sát bên trái khung nội dung, mỗi tính năng một biểu tượng (Lucy, 2027-01-01: theo phần đầu trang của ZeroGPT).
// Màn hình rộng hiện cả tên; hẹp hơn chỉ còn biểu tượng, rê chuột hoặc bấm Tab tới thì tên hiện ra. Dưới 1024px: dùng nút ☰.
// Danh sách mục lấy từ menu chung trong app/[locale]/layout.tsx.
import { createContext, useContext } from "react";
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

export function ToolRail() {
  const t = useT();
  const { links, path, isActive } = useNavLinks();
  return (
    <nav className="rail" aria-label={t("Tools", "Tính năng")}>
      {links
        .filter((l) => l.href !== "/admin")
        .map((l) => {
          const active = isActive(l);
          // Trang chủ có sẵn ô Kiểm tra trích dẫn, nên mục này sáng ở cả trang chủ
          const lit = active || (path === "/" && l.href === "/tools/reference-check");
          return (
            <Link key={l.href} href={l.href} className={lit ? "on" : undefined} aria-current={active ? "page" : undefined}>
              <MenuIcon href={l.href} />
              <span className="rail-name">{l.label}</span>
            </Link>
          );
        })}
    </nav>
  );
}

// Hai trang này có khung dán Kiểm tra trích dẫn: cột nằm ngay cạnh khung (ReferenceCheckForm.tsx)
const BESIDE_BOX = ["/", "/tools/reference-check"];
// Trang rộng gần hết màn hình: chỉ đủ chỗ cho biểu tượng
const WIDE = /^\/(?:guides|topics|tags|library|forum|admin|tools\/?$)/;

// Các trang còn lại: cột đi theo khi cuộn
export function PageRail() {
  const { path } = useNavLinks();
  if (BESIDE_BOX.includes(path)) return null;
  return (
    <div className={`page-rail${WIDE.test(path) ? " slim" : ""}`}>
      <ToolRail />
    </div>
  );
}
